# Vale da Bruma v0.16 — UV e materiais por objeto

Evolução direta da v0.15. Preserva a geometria, câmera espectadora, mapa, cabana, fauna, cachoeira, clima, reflexos e sombras. O formato de sete floats por vértice permanece inalterado.

## Importação e materiais
- `AssetPack.java`: OBJ com posições e coordenadas `vt` independentes, faces convexas trianguladas, índices positivos/negativos, materiais MTL `Kd` e `map_Kd` registrado. UV de objetos texturizados deve estar no intervalo [0,1]. Triangule modelos côncavos no editor. Normais importadas e glTF ainda não suportados.
- `map_Kd` seleciona um dos quatro nomes exatos: `iron.png`, `wood0.png`, `wood1.png`, `bark.png`. São slots de um atlas; não se abre caminho arbitrário indicado no MTL. A textura RGB substitui `Kd` quando o atlas está disponível; incorpore o tom desejado ao PNG. Se o atlas estiver ausente ou com tamanho inválido, usa `Kd`; modelos inválidos continuam acionando fallback procedural do banco. Não é um importador MTL universal.
- Banco com 1.344 vértices UV e três materiais. `tools/make_demo_bench.py` reconstrói modelo e MTL. Troncos próximos recebem UV cilíndricas, textura de casca (5.808 vértices); geometria, vento e demais atributos da vegetação preservados.
- O intervalo reservado de R (-4 a -5) representa U; G representa V, B o slot. O intervalo de folhas recortadas permanece separado. O passe de sombra distingue objetos UV de folhas; o passe principal e reflexão usam a mesma textura.

## Preparar texturas próprias
1. `python3 tools/make_object_textures.py` gera os quatro exemplos procedurais de 248×248 RGBA (dependências NumPy/Pillow).
2. Substitua os PNGs em `assets/materials/` por arte própria/licenciada. RGB = cor; A = altura para relevo, não transparência. Para altura neutra use alfa 128. Não são fotografias. O atlas é de 512×512 RGBA com 4px de borda duplicada por tile e filtro linear sem mipmaps (para evitar vazamento entre tiles); custa 1 MiB adicional na GPU sem contar alocações do driver. Mipmaps isolados por tile e normal maps dedicados ficam pendentes.
3. `python3 tools/pack_object_textures.py` converte as imagens no atlas `object.rgba`; mantém o eixo V padrão OBJ, com linhas invertidas. O PNG é processado offline, não no Android.
4. Exporte do Blender OBJ triangulado, Y para cima, metros, UV entre 0 e 1. Ajuste `map_Kd` para um dos nomes registrados; copie OBJ e MTL para `assets/models/bench.obj` e `bench.mtl`, ou integre via `AssetPack.model`/`Mesh.append`. Recompile. O banco continua decorativo, sem colisão adicional.

O atlas de terreno v0.15 (`detail.rgba`) continua funcionando separadamente, com as quatro máscaras anteriores, e pode ser reconstruído com `python3 tools/pack_materials.py assets/materials assets/materials/detail.rgba`.

## Validação
`bash tests/run-host.sh` requer JDK, Mesa EGL/GLES2, NumPy e Pillow. Resultados integrais em `tests/RESULTADOS-v0.16.txt`.
- Geometria estática de 705.663 vértices, exatamente igual à v0.15. 7.152 vértices passaram a utilizar UV (1.344 banco + 5.808 troncos). Testes confirmam posições e flex da vegetação preservadas.
- Índices UV negativos, três materiais do banco, fallback Kd e cinco casos inválidos UV/mapa rejeitados, além dos cinco casos inválidos de geometria da v0.15.
- A inversão de V no banco, sem mudar posições ou material, alterou 22.873 pixels; substituição do atlas por cinza alterou 33.374 pixels na mesma vista (inclui troncos). Valores não representam ganho de FPS.
- Passaram os testes de clima, fauna, sombras, reflexos, shaders GLES2 (com/sem extensão), culling e colisões. Capturas são do replay EGL desktop, não de Android.
- Limitações: texturas procedurais, quatro slots fixos, sem normal maps explícitos, sem material transparente externo ou glTF. Apenas banco e troncos usam UV nesta versão. Pode haver aliasing distante devido à ausência de mipmaps por tile. Desempenho em dispositivo físico não medido.

## Android
`bash build-apk.sh` com SDK Platform 35, Build Tools 35.0.0 e JDK. Workflow de GitHub Actions atualizado. A tentativa local falhou porque `toolchain/android-15/aapt2` não está instalado; nenhum APK v0.16 foi gerado. A camada Android não foi compilada neste ambiente.
