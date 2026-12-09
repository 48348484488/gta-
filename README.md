# Vale da Bruma v0.17 — normal maps e madeira da cabana

Evolução direta da v0.16. Preserva o mapa, modo espectador, clima, fauna, água, colisões e geometria estática. Os 3.840 vértices das faces longitudinais dos troncos das paredes da cabana passaram a utilizar UV e dois materiais de madeira. As extremidades, telhado, móveis e demais detalhes mantêm o material anterior. Não foram adicionados polígonos.

## Normal maps
- Quatro mapas tangent-space RGB, de 248 × 248, armazenados em atlas RGBA 512 × 512 com borda de 4 pixels. O atlas adicional ocupa 1 MiB de dados na GPU, sem mipmaps. `tools/make_normal_atlas.py` deriva os mapas de altura alfa das texturas existentes. São texturas procedurais, não fotografias.
- O shader reconstrói a base tangente/bitangente via derivadas de posição e UV. Ignora bases degeneradas e atenua o relevo à distância. Combina as componentes XY do normal map com o relevo existente. O passe de reflexão usa o mesmo shader. Sem extensão GL_OES_standard_derivatives, utiliza o shader de compatibilidade sem relevo. Atlas ausente ou tamanho incorreto retorna normal plana (128,128,255,255).
- Os quatro slots continuam fixos: iron, wood0, wood1, bark. A documentação do sistema OBJ e UV anterior está em `tests/README-v0.16.md`. Não há importação glTF, reconstrução dos modelos das árvores ou materiais fotográficos nesta versão.
- Para regenerar: `python3 tools/make_normal_atlas.py` (NumPy e Pillow). Para substituir os mapas por arte externa, use as mesmas dimensões, orientação OpenGL (+V para cima) e packing RGBA do script, mantendo as bordas. Não altere o atlas de cor sem atualizar o normal atlas correspondente.

## Validação
`bash tests/run-host.sh` executa os testes Java e replay Mesa EGL/GLES2 (JDK, NumPy, Pillow e bibliotecas EGL/GLESv2). Resultado em `tests/RESULTADOS-v0.17.txt`.
- 705.663 vértices estáticos (igual à v0.16). 10.992 vértices UV no total: 3.840 cabana, 5.808 troncos, 1.344 banco.
- Teste de posições da cabana antes/depois, tamanho do atlas e fallback plano aprovados. A troca isolada do normal atlas por mapa plano modificou 21.228 pixels da vista de teste do banco (mesma geometria, cor, câmera e clima); não é medida de realismo ou FPS.
- Regressões de geometria, clima, fauna, culling, reflexos, sombras, cachoeira e shaders com e sem derivadas aprovadas; nenhum erro GL nos frames testados.
- Capturas são do replay EGL desktop. Android físico e desempenho não verificados. A aparência ainda é estilizada.

## Android
Manifesto, script e workflow atualizados para 0.17. `bash build-apk.sh` falhou neste ambiente por falta de `toolchain/android-15/aapt2`. O workflow usa SDK Platform 35 e Build Tools 35.0.0; não foi executado aqui. Nenhum APK v0.17 gerado; a camada Android não foi compilada neste ambiente.
