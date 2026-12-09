#!/usr/bin/env python3
"""Collect physical Android Filament evidence with adb (no game files modified).
Usage: python tools/test_filament_device.py --serial SERIAL --backend vulkan
Requires an already installed dev.valepaz.experimental APK and USB debugging.
"""
import argparse
import json
import statistics
import re
import subprocess
import time
from pathlib import Path

PKG = "dev.valepaz.experimental"
ACTIVITY = PKG + "/.FilamentActivity"

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--serial", required=True)
    p.add_argument("--backend", choices=("vulkan", "opengl"), default="vulkan")
    p.add_argument("--timeout", type=int, default=180)
    p.add_argument("--quality", choices=("auto","economy","balanced","high"), default="auto")
    p.add_argument("--duration", type=int, default=60, help="minimum seconds after first frame per scenario")
    p.add_argument("--out", type=Path, default=Path("build/physical-device"))
    args = p.parse_args()
    if args.duration < 6 or args.timeout < args.duration + 15:
        p.error("--duration must be >= 6 and --timeout >= duration + 15")
    quality={"auto":0,"economy":1,"balanced":2,"high":3}[args.quality]
    def adb(*command, binary=False):
        result = subprocess.run(["adb", "-s", args.serial, *command],
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                check=True, timeout=60)
        return result.stdout if binary else result.stdout.decode("utf-8", errors="replace")
    if adb("get-state").strip() != "device":
        raise RuntimeError("Device not authorized or connected")
    if args.serial.startswith("emulator-") or adb("shell", "getprop", "ro.kernel.qemu").strip() == "1" or adb("shell", "getprop", "ro.boot.qemu").strip() == "1":
        raise RuntimeError("Physical device required")
    if not adb("shell", "pm", "path", PKG).strip().startswith("package:"):
        raise RuntimeError("Install the Filament Lab APK first")
    root = args.out / (time.strftime("%Y%m%d-%H%M%S") + "-" + args.backend)
    root.mkdir(parents=True, exist_ok=False)
    report = {"backend": args.backend, "quality": args.quality, "duration": args.duration, "device": {
        key: adb("shell", "getprop", key).strip()
        for key in ("ro.product.model", "ro.build.version.sdk", "ro.product.cpu.abi")
    }, "cases": {}}
    (root / "package.txt").write_text(adb("shell","dumpsys","package",PKG),encoding="utf-8")
    cases = (("day",0,1,1),("night",2,3,1),("lake",3,1,1),("lake-no-reflection",3,1,0),("rain",0,4,1))
    try:
        for name, pose, weather, reflection in cases:
            adb("shell", "am", "force-stop", PKG)
            launch = adb("shell", "am", "start", "-W", "-n", ACTIVITY,
                         "--es", "backend", args.backend, "--ei", "pose", str(pose),
                         "--ei", "weather", str(weather), "--ei", "quality", str(quality),
                         "--ei", "reflection", str(reflection))
            (root / (name + "-start.txt")).write_text(launch, encoding="utf-8")
            deadline = time.monotonic() + args.timeout
            logs = ""
            first = False
            first_time = None
            samples = []
            pid = ""
            pids = adb("shell", "pidof", PKG).strip().split()
            if pids:
                pid = pids[0]
            while time.monotonic() < deadline and pid:
                if pid not in adb("shell", "pidof", PKG).strip().split():
                    break
                logs = adb("logcat", "-d", "--pid=" + pid, "-s", "ValeFilament:I")
                first = "FIRST_FRAME_COMPLETE" in logs
                samples = [(float(fps), int(count)) for fps, count in re.findall(
                    r"Filament \| ([0-9.]+) FPS \|.*?submitted=(\d+)", logs)]
                if first and first_time is None:
                    first_time = time.monotonic()
                if "Initialization failed" in logs:
                    break
                if first_time is not None and time.monotonic()-first_time >= args.duration and len(samples)>=3 and samples[-1][1]>samples[-3][1]:
                    break
                time.sleep(2)
            (root / (name + "-log.txt")).write_text(logs, encoding="utf-8")
            screenshot = adb("exec-out", "screencap", "-p", binary=True)
            (root / (name + ".png")).write_bytes(screenshot)
            memory = adb("shell", "dumpsys", "meminfo", PKG)
            (root / (name + "-memory.txt")).write_text(memory, encoding="utf-8")
            alive = bool(pid and pid in adb("shell", "pidof", PKG).strip().split())
            # These are submission rates, not display presentation or GPU timings.
            perf=[{"fps":float(a),"callbacks":int(b),"skipped":int(c),"cpu_mean_ms":float(d),"cpu_max_ms":float(e),"thermal":int(f),"tier":int(g),"heap_mib":float(h)} for a,b,c,d,e,f,g,h in re.findall(r"PERF fps=([0-9.]+) callbacks=(\d+) skipped=(\d+) cpuMeanMs=([0-9.]+) cpuMaxMs=([0-9.]+) thermal=(\d+) tier=(\d+) heapMiB=([0-9.]+)",logs)]
            pss=[int(v) for v in re.findall(r"MEMORY totalPssKiB=(\d+)",logs)]
            observed=first_time is not None and time.monotonic()-first_time>=args.duration
            elapsed_samples=[x[0] for x in samples]
            surface=adb("shell","dumpsys","SurfaceFlinger","--list")
            (root/(name+"-layers.txt")).write_text(surface,encoding="utf-8")
            passed = (first and observed and alive and "Initialization failed" not in logs and
                      len(samples) >= 3 and samples[-1][1] > samples[-3][1] and
                      screenshot.startswith(b"\x89PNG\r\n\x1a\n"))
            report["cases"][name] = {"passed": passed, "first_frame": first,
                "process_alive": alive, "submitted_fps_samples": [x[0] for x in samples],
                "submitted_frame_counts": [x[1] for x in samples],
                "median_submitted_fps": statistics.median(elapsed_samples) if elapsed_samples else None,
                "min_window_submitted_fps": min(elapsed_samples) if elapsed_samples else None,
                "perf_windows": perf,"pss_kib_samples":pss,
                "reflection_pass_logged": "REFLECTION_PASS" in logs,
                "rain_upload_logged":"RAIN_UPLOAD" in logs,
                "fauna_upload_logged":"FAUNA_UPLOAD" in logs,
                "observed_duration":bool(observed)}
            print(name, report["cases"][name], flush=True)
    finally:
        adb("shell", "am", "force-stop", PKG)
        (root / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print("Evidence:", root)
    # Submitted FPS is not GPU-presented FPS; inspect screenshots for visual correctness.
    return 0 if len(report["cases"]) == len(cases) and all(v["passed"] for v in report["cases"].values()) else 1

if __name__ == "__main__":
    raise SystemExit(main())
