(() => {
 const baseLanguage=locale=>locale?.toLowerCase().split('-')[0];
 const locales=[navigator.language,...(navigator.languages??[])];
 const requested=baseLanguage(new URLSearchParams(location.search).get('lang'));
 const language=requested||(locales.some(locale=>baseLanguage(locale)==='ko')?'ko':baseLanguage(navigator.languages?.[0]||navigator.language)||'ko');
 if (language === 'ko') return;

 // Korean source, English, Simplified Chinese, Japanese, Spanish.
 const labels = new Map(`프로젝트|Project|项目|プロジェクト|Proyecto
프로젝트 시작|Start a project|开始项目|プロジェクトを開始|Iniciar proyecto
새 프로젝트|New project|新建项目|新規プロジェクト|Nuevo proyecto
빈 프로젝트 만들기|Create empty project|创建空白项目|空のプロジェクトを作成|Crear proyecto vacío
열린 곡으로 시작|Continue with the open song|继续当前曲目|開いている曲を続ける|Continuar con la canción abierta
프로젝트 불러오기|Open project|打开项目|プロジェクトを開く|Abrir proyecto
프로젝트 링크 공유|Share project link|分享项目链接|プロジェクトリンクを共有|Compartir enlace del proyecto
저장|Save|保存|保存|Guardar
다른 이름으로 저장|Save as|另存为|名前を付けて保存|Guardar como
오디오로 저장|Export audio|导出音频|オーディオを書き出す|Exportar audio
불러오기|Open|打开|開く|Abrir
도움말|Help|帮助|ヘルプ|Ayuda
채팅|Chat|聊天|チャット|Chat
내 샘플|My samples|我的采样|マイサンプル|Mis muestras
장치 및 백업 설정|Devices and backup|设备与备份|デバイスとバックアップ|Dispositivos y copias
백업 저장|Save backup|保存备份|バックアップを保存|Guardar copia
백업 복구|Restore backup|恢复备份|バックアップを復元|Restaurar copia
백업 불러오기|Open backup|打开备份|バックアップを開く|Abrir copia
작업 복구|Restore work|恢复上次工作|作業を復元|Recuperar trabajo
글꼴|Font|字体|フォント|Fuente
색상 테마|Color theme|配色主题|カラーテーマ|Tema de color
테마|Theme|主题|テーマ|Tema
배경 사진|Background image|背景图片|背景画像|Imagen de fondo
재생|Play|播放|再生|Reproducir
정지|Stop|停止|停止|Detener
메트로놈|Metronome|节拍器|メトロノーム|Metrónomo
루프 재생|Loop playback|循环播放|ループ再生|Reproducción en bucle
녹음|Record|录音|録音|Grabar
녹음 정지|Stop recording|停止录音|録音を停止|Detener grabación
트랙 에디터|Track editor|轨道编辑器|トラックエディター|Editor de pistas
트랙 편집|Track editor|轨道编辑器|トラック編集|Editor de pistas
스텝 시퀀서|Step sequencer|步进音序器|ステップシーケンサー|Secuenciador por pasos
축약형|Compact|紧凑|コンパクト|Compacto
피아노롤|Piano roll|钢琴卷帘|ピアノロール|Piano roll
샘플 에디터|Sample editor|采样编辑器|サンプルエディター|Editor de muestras
슬라이서|Slicer|切片器|スライサー|Cortador
믹서|Mixer|混音器|ミキサー|Mezclador
스테레오 아웃|Stereo out|立体声输出|ステレオ出力|Salida estéreo
트랙|Track|轨道|トラック|Pista
트랙 추가|Add track|添加轨道|トラックを追加|Añadir pista
오디오 트랙 추가|Add audio track|添加音频轨道|オーディオトラックを追加|Añadir pista de audio
도구|Tools|工具|ツール|Herramientas
가상 건반|Virtual keyboard|虚拟键盘|バーチャルキーボード|Teclado virtual
옥타브|Octave|八度|オクターブ|Octava
확장|Expand|展开|展開|Expandir
최대화|Maximize|最大化|最大化|Maximizar
원래 크기|Restore size|恢复大小|元のサイズ|Restaurar tamaño
팝업으로 전환|Pop out|弹出窗口|ポップアウト|Abrir en ventana
닫기|Close|关闭|閉じる|Cerrar
취소|Cancel|取消|キャンセル|Cancelar
확인|OK|确定|確認|Aceptar
설정|Settings|设置|設定|Ajustes
편집 도구|Editing tool|编辑工具|編集ツール|Herramienta de edición
포인터|Pointer|指针|ポインター|Puntero
연필|Pencil|铅笔|鉛筆|Lápiz
지우개|Eraser|橡皮擦|消しゴム|Borrador
가위|Scissors|剪刀|はさみ|Tijeras
이름|Name|名称|名前|Nombre
이름 수정|Rename|重命名|名前を変更|Renombrar
삭제|Delete|删除|削除|Eliminar
리전 삭제|Delete region|删除片段|リージョンを削除|Eliminar región
선택 리전 삭제|Delete selected regions|删除选中的片段|選択リージョンを削除|Eliminar regiones seleccionadas
선택 리전 복제|Duplicate selected regions|复制选中的片段|選択リージョンを複製|Duplicar regiones seleccionadas
리전 전체선택|Select all regions|选择所有片段|すべてのリージョンを選択|Seleccionar todas las regiones
트랙 복제|Duplicate track|复制轨道|トラックを複製|Duplicar pista
복사|Copy|复制|コピー|Copiar
붙여넣기|Paste|粘贴|貼り付け|Pegar
복제|Duplicate|创建副本|複製|Duplicar
전체선택|Select all|全选|すべて選択|Seleccionar todo
전체삭제|Delete all|全部删除|すべて削除|Eliminar todo
실행 취소|Undo|撤销|取り消し|Deshacer
다시 실행|Redo|重做|やり直し|Rehacer
Undo 목록|Undo history|撤销历史|取り消し履歴|Historial de cambios
되돌릴 변경이 없습니다.|No changes to undo.|没有可撤销的更改。|取り消す変更はありません。|No hay cambios que deshacer.
그리드|Grid|网格|グリッド|Cuadrícula
스냅|Snap|吸附|スナップ|Ajuste
마디|Bar|小节|小節|Compás
마디 미리보기|Bar previews|小节预览|小節プレビュー|Vistas previas de compases
마디 추가|Add bar|添加小节|小節を追加|Añadir compás
마디 편집|Edit bar|编辑小节|小節を編集|Editar compás
마디 노트 삭제|Delete notes in bar|删除小节内的音符|小節内のノートを削除|Borrar notas del compás
노트 삭제|Delete notes|删除音符|ノートを削除|Borrar notas
마디 삭제|Delete bar|删除小节|小節を削除|Borrar compás
박|Beat|拍|拍|Pulso
자동|Auto|自动|自動|Auto
끄기|Off|关闭|オフ|Desactivado
없음|None|无|なし|Ninguno
오디오 퀀타이즈|Quantize audio|音频量化|オーディオをクオンタイズ|Cuantizar audio
오토메이션|Automation|自动化|オートメーション|Automatización
오토메이션 녹음|Record automation|录制自动化|オートメーションを記録|Grabar automatización
패턴|Pattern|样式|パターン|Patrón
MIDI 패턴|MIDI pattern|MIDI 样式|MIDI パターン|Patrón MIDI
편집 패턴|Edit pattern|编辑样式|パターン編集|Editar patrón
새 패턴|New pattern|新建样式|新規パターン|Nuevo patrón
패턴 삭제|Delete pattern|删除样式|パターンを削除|Eliminar patrón
입력|Input|输入|入力|Entrada
출력|Output|输出|出力|Salida
녹음 입력|Recording input|录音输入|録音入力|Entrada de grabación
기본 입력|Default input|默认输入|既定の入力|Entrada predeterminada
기본 출력|Default output|默认输出|既定の出力|Salida predeterminada
내장 마이크|Built-in microphone|内置麦克风|内蔵マイク|Micrófono integrado
MIDI 장치|MIDI devices|MIDI 设备|MIDI デバイス|Dispositivos MIDI
MIDI 연결|Connect MIDI|连接 MIDI|MIDI を接続|Conectar MIDI
MIDI 포트 추가|Add MIDI port|添加 MIDI 端口|MIDI ポートを追加|Añadir puerto MIDI
포트|Port|端口|ポート|Puerto
입력 채널|Input channel|输入通道|入力チャンネル|Canal de entrada
출력 채널|Output channel|输出通道|出力チャンネル|Canal de salida
볼륨|Volume|音量|音量|Volumen
팬|Pan|声像|パン|Panorámica
패닝|Pan|声像|パン|Panorámica
샌드|Sends|发送|センド|Envíos
리버브 샌드|Reverb send|混响发送|リバーブセンド|Envío de reverberación
딜레이 샌드|Delay send|延迟发送|ディレイセンド|Envío de retardo
컴프레서 샌드|Compressor send|压缩器发送|コンプセンド|Envío de compresión
인서트|Insert|插入效果|インサート|Inserto
인서트 효과|Insert effects|插入效果|インサートエフェクト|Efectos de inserción
버스 이펙터|Bus effects|总线效果|バスエフェクト|Efectos de bus
리미터|Limiter|限幅器|リミッター|Limitador
실링|Ceiling|输出上限|シーリング|Techo
릴리즈|Release|释放|リリース|Liberación
자동 릴리즈|Auto release|自动释放|自動リリース|Liberación automática
감쇄|Reduction|衰减|減衰|Reducción
로우컷|Low cut|低切|ローカット|Corte de graves
그래픽 채널 EQ|Graphic channel EQ|图示通道均衡器|グラフィックチャンネル EQ|EQ gráfico de canal
채널 컴프레서|Channel compressor|通道压缩器|チャンネルコンプレッサー|Compresor de canal
파일 불러오기|Load file|载入文件|ファイルを読み込む|Cargar archivo
샘플 불러오기|Load sample|载入采样|サンプルを読み込む|Cargar muestra
웨이브 불러오기|Load WAV|载入 WAV|WAV を読み込む|Cargar WAV
파일 교체|Replace file|替换文件|ファイルを置き換える|Reemplazar archivo
샘플 교체|Replace sample|替换采样|サンプルを置き換える|Reemplazar muestra
미리듣기|Preview|试听|試聴|Escuchar
미리 듣기|Preview|试听|試聴|Escuchar
파일명 또는 경로|File name or path|文件名或路径|ファイル名またはパス|Nombre de archivo o ruta
폴더 이름|Folder name|文件夹名称|フォルダー名|Nombre de carpeta
새 폴더|New folder|新建文件夹|新規フォルダー|Nueva carpeta
폴더 삭제|Delete folder|删除文件夹|フォルダーを削除|Eliminar carpeta
이름 바꾸기|Rename|重命名|名前を変更|Renombrar
자동 슬라이스|Auto slice|自动切片|自動スライス|Corte automático
슬라이스 적용|Apply slices|应用切片|スライスを適用|Aplicar cortes
선택 슬라이스|Selected slice|所选切片|選択スライス|Corte seleccionado
BPM 감지|Detect BPM|检测 BPM|BPM を検出|Detectar BPM
노트 길이|Note length|音符长度|ノートの長さ|Duración de nota
키|Key|调|キー|Tonalidad
스케일|Scale|音阶|スケール|Escala
랜덤 동물의 숲|Random Animal Crossing|随机动物森友会|ランダムどうぶつの森|Animal Crossing aleatorio
동물의 숲 음색|Animal Crossing sound|动物森友会音色|どうぶつの森の音色|Sonido de Animal Crossing
랜덤 데모 불러오기|Open random demo|载入随机演示|ランダムデモを開く|Abrir demo aleatoria
랜덤 음악 제조기|Random music generator|随机音乐生成器|ランダム音楽ジェネレーター|Generador de música aleatoria
베를린 테크노|Berlin techno|柏林 Techno|ベルリンテクノ|Techno de Berlín
애시드 테크노|Acid techno|酸性 Techno|アシッドテクノ|Acid techno
랜덤 애시드 힙합|Random acid hip-hop|随机酸性嘻哈|ランダムアシッドヒップホップ|Hip-hop acid aleatorio
귀신 나올 것 같은 노래|Haunted song|灵异曲目|幽霊が出そうな曲|Canción embrujada
사이키델릭 트랜스|Psytrance|迷幻 Trance|サイケデリックトランス|Trance psicodélico
중국 박진영 타입비트|Chinese J.Y. Park-type beat|中国朴振荣风格节拍|中国風 J.Y. Park タイプビート|Beat chino estilo J.Y. Park
랜덤 원썬 김진표 타입비트|Random Onesun / Kim Jin-pyo-type beat|随机 Onesun／金振彪风格节拍|ランダム Onesun／キム・ジンピョ風ビート|Beat aleatorio estilo Onesun / Kim Jin-pyo
랜덤 중학생이 찍었을 거 같은 비트|Random middle-school-style beat|随机中学生风格节拍|ランダム中学生風ビート|Beat aleatorio de estilo escolar
장르|Genre|风格|ジャンル|Género
작업 화면|Workspace|工作区|作業画面|Espacio de trabajo
한 번 탭: 추가 · 두 번 탭: 삭제|Tap to add · Double-tap to delete|轻点添加 · 双击删除|タップで追加 · ダブルタップで削除|Toca para añadir · Toca dos veces para eliminar
빈칸 더블클릭으로 MIDI 리전 추가|Double-click an empty area to add a MIDI region|双击空白区域添加 MIDI 片段|空欄をダブルクリックして MIDI リージョンを追加|Haz doble clic en un espacio vacío para añadir una región MIDI
오디오 파일을 트랙에 놓기|Drop audio files on a track|将音频文件拖放到轨道|オーディオファイルをトラックにドロップ|Suelta archivos de audio sobre una pista
브라우저에서 비트를 만들고 프로젝트를 공유하세요.|Make beats and share projects in your browser.|在浏览器中制作节拍并分享项目。|ブラウザーでビートを作成し、プロジェクトを共有できます。|Crea ritmos y comparte proyectos desde tu navegador.
저장하지 않은 변경이 있습니다. 계속하려면 같은 항목을 한 번 더 누르세요.|Unsaved changes. Select the same option again to continue.|有未保存的更改。再次选择同一项即可继续。|保存されていない変更があります。続けるには同じ項目をもう一度選択してください。|Hay cambios sin guardar. Vuelve a seleccionar la misma opción para continuar.
방향키|Arrow keys|方向键|矢印キー|Flechas
로 확대·축소|to zoom|缩放|で拡大・縮小|para acercar o alejar
빈 칸 더블클릭으로 MIDI 리전 추가|Double-click an empty area to add a MIDI region|双击空白区域添加 MIDI 片段|空欄をダブルクリックして MIDI リージョンを追加|Haz doble clic en un espacio vacío para añadir una región MIDI
좌클릭: 노트 추가 · 우클릭: 삭제|Left-click to add · Right-click to delete|左键添加 · 右键删除|左クリックで追加 · 右クリックで削除|Clic izquierdo para añadir · Clic derecho para borrar
트랙 오프셋|Track offset|轨道偏移|トラックオフセット|Desfase de pista
리전 오프셋|Region offset|片段偏移|リージョンオフセット|Desfase de región
노트 오프셋|Note offset|音符偏移|ノートオフセット|Desfase de nota
스텝 오프셋|Step offset|步进偏移|ステップオフセット|Desfase de paso
스냅:|Snap:|吸附：|スナップ：|Ajuste:
Space · 재생/정지|Space · Play/stop|空格 · 播放／停止|Space · 再生／停止|Espacio · Reproducir/detener
피아노롤 편집 도구|Piano roll tools|钢琴卷帘编辑工具|ピアノロール編集ツール|Herramientas del piano roll
노트|Notes|音符|ノート|Notas
노트 전체선택|Select all notes|选择所有音符|すべてのノートを選択|Seleccionar todas las notas
노트 속성|Note properties|音符属性|ノートのプロパティ|Propiedades de nota
랜덤|Random|随机|ランダム|Aleatorio
랜덤 노트|Random notes|随机音符|ランダムノート|Notas aleatorias
랜덤 멜로디 생성|Generate a random melody|生成随机旋律|ランダムメロディーを生成|Generar melodía aleatoria
아르페지오|Arpeggio|琶音|アルペジオ|Arpegio
스트럼|Strum|扫弦|ストラム|Rasgueo
퀀타이즈|Quantize|量化|クオンタイズ|Cuantizar
Ctrl+D · 선택 길이에 맞춰 복제|Ctrl+D · Duplicate by selection length|Ctrl+D · 按选区长度复制|Ctrl+D · 選択範囲の長さで複製|Ctrl+D · Duplicar según la duración de la selección
선택 복제|Duplicate selection|复制选区|選択範囲を複製|Duplicar selección
선택 삭제|Delete selection|删除选区|選択範囲を削除|Eliminar selección
곡 설정|Song settings|曲目设置|曲の設定|Ajustes de la canción
프리지안|Phrygian|弗里吉亚调式|フリジアン|Frigio
마이너|Minor|小调|マイナー|Menor
메이저|Major|大调|メジャー|Mayor
드래그하여 창 이동|Drag to move window|拖动以移动窗口|ドラッグでウィンドウを移動|Arrastra para mover la ventana
음정|Pitch|音高|音程|Altura
편집 창 높이 조절|Resize editor height|调整编辑器高度|エディターの高さを調整|Ajustar altura del editor
드래그 또는 위아래 방향키로 높이 조절|Drag or use Up/Down to resize|拖动或按上下方向键调整高度|ドラッグまたは上下キーで高さを調整|Arrastra o usa Arriba/Abajo para ajustar la altura
대상|Target|目标|対象|Destino
벨로서티|Velocity|力度|ベロシティ|Velocidad
글리산도|Glide|滑音|グライド|Deslizamiento
레가토|Legato|连奏|レガート|Ligado
음 연결|Connect notes|连接音符|音をつなぐ|Unir notas
적용|Apply|应用|適用|Aplicar
다시 생성|Generate again|重新生成|再生成|Volver a generar
노트 편집|Note editing|编辑音符|ノート編集|Edición de notas
노트 효과와 곡 설정|Note effects and song settings|音符效果和曲目设置|ノート効果と曲の設定|Efectos de nota y ajustes de canción
그리기|Draw|绘制|描画|Dibujar
브러시|Brush|画笔|ブラシ|Pincel
영역 선택|Marquee select|框选|範囲選択|Selección de área
자르기|Cut|切割|カット|Cortar
음소거|Mute|静音|ミュート|Silenciar
스크롤|Scroll|滚动|スクロール|Desplazar
슬라이스|Slice|切片|スライス|Corte
방향|Direction|方向|方向|Dirección
상행|Ascending|上行|上行|Ascendente
하행|Descending|下行|下行|Descendente
왕복|Up and down|往返|往復|Ida y vuelta
낮은 음부터|Low notes first|从低音开始|低音から|Notas graves primero
높은 음부터|High notes first|从高音开始|高音から|Notas agudas primero
스텝 간격|Step interval|步进间隔|ステップ間隔|Intervalo de paso
랜덤 모드|Random mode|随机模式|ランダムモード|Modo aleatorio
리듬과 음높이|Rhythm and pitch|节奏和音高|リズムと音程|Ritmo y altura
음높이만|Pitch only|仅音高|音程のみ|Solo altura
기준음|Root note|根音|ルート音|Nota raíz
음 사이 지연|Delay between notes|音符间延迟|ノート間の遅延|Retardo entre notas
강도 %|Strength %|强度 %|強度 %|Intensidad %
길이|Length|长度|長さ|Duración
끝점도 조정|Adjust endpoints|同时调整结尾|終了位置も調整|Ajustar los finales
그대로 유지|Keep unchanged|保持原样|現在のまま|Conservar
전체 재생에 반영 중|Previewing in playback|正在随项目试听|再生に反映中|Previsualización durante la reproducción
미리 듣기 정지|Stop preview|停止试听|試聴を停止|Detener previsualización
재생 중|Playing|正在播放|再生中|Reproduciendo
동물의 숲|Animal Crossing|动物森友会|どうぶつの森|Animal Crossing
동물의 숲 킷|Animal Crossing kit|动物森友会音色组|どうぶつの森キット|Kit de Animal Crossing
동물의 숲 하드코어 키트|Animal Crossing Hardcore kit|动物森友会硬核音色组|どうぶつの森ハードコアキット|Kit hardcore de Animal Crossing
동물의 숲 킷 불러오는 중…|Loading the Animal Crossing kit…|正在加载动物森友会音色组…|どうぶつの森キットを読み込み中…|Cargando el kit de Animal Crossing…
Charge 킷|Charge kit|Charge 套件|Charge キット|Kit Charge
GM 악기|GM instruments|GM 乐器|GM 楽器|Instrumentos GM
샘플러|Sampler|采样器|サンプラー|Sampler
멀티 샘플러|Multisampler|多重采样器|マルチサンプラー|Multimuestreador
GM 드럼|GM drums|GM 鼓组|GM ドラム|Batería GM
샘플 폴더 불러오기|Import sample folder|导入采样文件夹|サンプルフォルダーを読み込む|Importar carpeta de muestras
WAV 불러오기|Import WAV|导入 WAV|WAV を読み込む|Importar WAV
SF2 불러오기|Import SF2|导入 SF2|SF2 を読み込む|Importar SF2
샘플 검색|Search samples|搜索采样|サンプルを検索|Buscar muestras
샘플 가져오기 도움말|Sample import help|采样导入帮助|サンプルの読み込みヘルプ|Ayuda de importación
저장된 샘플|Saved samples|已保存的采样|保存済みサンプル|Muestras guardadas
더 보기|Show more|显示更多|もっと表示|Mostrar más
SF2 프리셋|SF2 presets|SF2 预设|SF2 プリセット|Preajustes SF2
트랙에 적용|Apply to track|应用到轨道|トラックに適用|Aplicar a la pista
새 트랙에 추가|Add to new track|添加到新轨道|新規トラックに追加|Añadir a una pista nueva
탐색기나 Finder에서 WAV, SF2와 드럼킷 ZIP 파일을 이 창으로 끌어다 놓을 수 있습니다. ZIP에서는 WAV만 가져옵니다.|Drop WAV, SF2 or drum kit ZIP files here from Explorer or Finder. Only WAV files are imported from ZIP archives.|可从资源管理器或 Finder 拖入 WAV、SF2 或鼓组 ZIP。ZIP 中仅导入 WAV 文件。|エクスプローラーや Finder から WAV、SF2、ドラムキット ZIP をここにドロップできます。ZIP からは WAV のみ読み込みます。|Arrastra archivos WAV, SF2 o ZIP de kits de batería desde el Explorador o Finder. De los ZIP solo se importan archivos WAV.
표시할 프로젝트 이름|Project display name|显示的项目名称|表示するプロジェクト名|Nombre visible del proyecto
프로젝트 이름|Project name|项目名称|プロジェクト名|Nombre del proyecto
공유 주소|Share URL|分享地址|共有 URL|URL para compartir
링크 만들기|Create link|创建链接|リンクを作成|Crear enlace
링크 복사|Copy link|复制链接|リンクをコピー|Copiar enlace
공유 주소 준비 중…|Preparing share link…|正在准备分享链接…|共有リンクを準備中…|Preparando enlace…
짧은 공유 링크가 준비됐습니다.|Your short share link is ready.|短分享链接已生成。|短い共有リンクを作成しました。|El enlace corto está listo.
링크를 복사했습니다.|Link copied.|已复制链接。|リンクをコピーしました。|Enlace copiado.
주소를 선택했습니다. 복사해서 공유하세요.|URL selected. Copy it to share.|地址已选中，可复制分享。|URL を選択しました。コピーして共有してください。|URL seleccionada. Cópiala para compartirla.
코드는 24시간 동안 사용할 수 있습니다.|The code is valid for 24 hours.|代码在 24 小时内有效。|コードは24時間有効です。|El código es válido durante 24 horas.
링크 만들기를 누르면 현재 프로젝트가 공유용으로 저장됩니다. 링크를 받은 사람은 프로젝트와 포함된 샘플을 열 수 있습니다.|Create a link to save a shareable copy of this project. People with the link can open the project and its included samples.|创建链接会保存当前项目的可分享副本。收到链接的人可以打开项目和其中的采样。|リンクを作成すると、現在のプロジェクトの共有用コピーを保存します。リンクを受け取った人はプロジェクトと同梱サンプルを開けます。|Crea un enlace para guardar una copia compartible del proyecto. Quien tenga el enlace puede abrir el proyecto y las muestras incluidas.
니애미룹스 도움말|Niemi Loops help|你妈妈帮助|Niemi Loops ヘルプ|Ayuda de Niemi Loops
Niemi Loops 1.2 업데이트|Niemi Loops 1.2 updates|你妈妈 1.2 更新|Niemi Loops 1.2 の更新|Novedades de Niemi Loops 1.2
사용자 매뉴얼 전체 보기 (PDF)|Open full manual (PDF, Korean)|查看完整手册（韩语 PDF）|ユーザーマニュアル全文（韓国語 PDF）|Abrir manual completo (PDF en coreano)
첫 비트 만들기|Make your first beat|制作第一个节拍|最初のビートを作成|Crea tu primer ritmo
피아노롤과 슬라이스|Piano roll and slicing|钢琴卷帘与切片|ピアノロールとスライス|Piano roll y cortes
믹서와 이펙터|Mixer and effects|混音器与效果|ミキサーとエフェクト|Mezclador y efectos
MIDI 녹음과 라이브 녹음|MIDI and live recording|MIDI 与实时录音|MIDI 録音とライブ録音|Grabación MIDI y en directo
프로젝트 저장과 파일 내보내기|Save projects and export files|保存项目与导出文件|プロジェクトの保存と書き出し|Guardar proyectos y exportar archivos
데스크톱 단축키|Desktop shortcuts|桌面快捷键|デスクトップのショートカット|Atajos de escritorio
단축키 목차|Shortcut index|快捷键目录|ショートカット目次|Índice de atajos
화면 전환·재생|Views and playback|视图切换与播放|画面切り替えと再生|Vistas y reproducción
트랙·리전 편집|Track and region editing|轨道与片段编辑|トラックとリージョン編集|Edición de pistas y regiones
피아노롤·건반|Piano roll and keyboard|钢琴卷帘与键盘|ピアノロールと鍵盤|Piano roll y teclado
프로젝트·실행취소|Projects and undo|项目与撤销|プロジェクトと取り消し|Proyectos y deshacer
트랙 편집 / 스텝 시퀀서 / 피아노롤 / 샘플 에디터 / 슬라이서 / 믹서|Track editor / Step sequencer / Piano roll / Sample editor / Slicer / Mixer|轨道编辑器／步进音序器／钢琴卷帘／采样编辑器／切片器／混音器|トラックエディター／ステップシーケンサー／ピアノロール／サンプルエディター／スライサー／ミキサー|Editor de pistas / Secuenciador / Piano roll / Editor de muestras / Cortador / Mezclador
편곡·스텝·믹서 바로 열기|Open arrangement, steps or mixer|直接打开编曲、步进或混音器|アレンジ・ステップ・ミキサーを直接開く|Abrir arreglo, pasos o mezclador
다음 화면|Next view|下一个视图|次の画面|Siguiente vista
재생·정지|Play or stop|播放或停止|再生・停止|Reproducir o detener
트랙 선택 이동|Move track selection|移动轨道选择|トラック選択を移動|Mover selección de pista
트랙 편집으로 이동|Go to the track editor|前往轨道编辑器|トラックエディターに移動|Ir al editor de pistas
선택 리전 또는 포커스된 트랙 잘라내기|Cut the selected region or focused track|剪切所选片段或当前轨道|選択リージョンまたはフォーカス中のトラックを切り取る|Cortar la región seleccionada o la pista activa
숫자 키패드 Delete|Numeric keypad Delete|数字键盘 Delete|テンキーの Delete|Suprimir del teclado numérico
Num Lock 끔|Num Lock off|关闭 Num Lock|Num Lock オフ|Bloq Num desactivado
선택 트랙의 이전 / 다음 프리셋 또는 샘플|Previous or next preset or sample on selected track|所选轨道的上一个或下一个预设或采样|選択トラックの前後のプリセットまたはサンプル|Preajuste o muestra anterior o siguiente de la pista seleccionada
편곡과 피아노롤 확대·축소|Zoom arrangement and piano roll|缩放编曲和钢琴卷帘|アレンジとピアノロールを拡大・縮小|Ampliar o reducir arreglo y piano roll
트랙패드 또는 터치 화면에서 두 손가락 핀치|Pinch with two fingers on the trackpad or touchscreen|在触控板或触屏上用双指捏合|トラックパッドまたはタッチ画面で2本指をピンチ|Pellizca con dos dedos en el panel táctil o la pantalla
포인터 기준 편곡 확대·축소|Zoom arrangement around pointer|以指针为中心缩放编曲|ポインターを中心にアレンジを拡大・縮小|Ampliar o reducir el arreglo en torno al puntero
Option+스크롤|Option+Scroll|Option+滚动|Option+スクロール|Option+Desplazar
Alt+스크롤|Alt+Scroll|Alt+滚动|Alt+スクロール|Alt+Desplazar
Ctrl+스크롤|Ctrl+Scroll|Ctrl+滚动|Ctrl+スクロール|Ctrl+Desplazar
편곡 리전 전체 선택|Select all arrangement regions|选择所有编曲片段|アレンジの全リージョンを選択|Seleccionar todas las regiones del arreglo
편곡창의 위·아래 트랙 선택|Select the track above or below|选择上一条或下一条轨道|上下のトラックを選択|Seleccionar la pista de arriba o de abajo
리전 추가 선택 / 트랙 헤더 범위 선택|Add regions to selection or select a range of tracks|追加选择片段或选择轨道范围|リージョンを追加選択またはトラックを範囲選択|Añadir regiones o seleccionar un intervalo de pistas
Shift+클릭|Shift+Click|Shift+单击|Shift+クリック|Shift+Clic
뮤트 / 솔로|Mute / Solo|静音／独奏|ミュート／ソロ|Silencio / Solo
전체 뮤트·솔로 전환|Toggle mute or solo for all tracks|切换所有轨道的静音或独奏|全トラックのミュート・ソロを切り替える|Alternar silencio o solo en todas las pistas
재생 커서 한 스텝 이동|Move playhead by one step|将播放头移动一步|再生ヘッドを1ステップ移動|Mover el cabezal un paso
커서에서 리전 자르기|Split region at playhead|在播放头处切分片段|再生ヘッドでリージョンを分割|Dividir la región en el cabezal
선택 리전 합치기|Join selected regions|合并选中的片段|選択リージョンを結合|Unir regiones seleccionadas
리전 복사 / 붙여넣기|Copy or paste regions|复制或粘贴片段|リージョンをコピー／貼り付け|Copiar o pegar regiones
선택 리전 오른쪽에 복제. 리전 선택이 없으면 트랙 복제|Duplicate regions to the right, or duplicate the track if no region is selected|将所选片段向右复制，未选择片段时复制轨道|右側にリージョンを複製。未選択ならトラックを複製|Duplicar regiones a la derecha o duplicar la pista si no hay regiones seleccionadas
스냅 임시 해제|Temporarily disable snap|暂时关闭吸附|スナップを一時解除|Desactivar temporalmente el ajuste
Ctrl+드래그|Ctrl+Drag|Ctrl+拖动|Ctrl+ドラッグ|Ctrl+Arrastrar
Alt+드래그|Alt+Drag|Alt+拖动|Alt+ドラッグ|Alt+Arrastrar
Option+드래그|Option+Drag|Option+拖动|Option+ドラッグ|Option+Arrastrar
리전 본문 드래그 복사 / 오른쪽 끝 드래그 타임스트레치|Drag region to copy or drag right edge to time-stretch|拖动片段以复制，拖动右边缘以时间拉伸|リージョンをドラッグしてコピー、右端をドラッグしてタイムストレッチ|Arrastrar la región para copiar o su borde derecho para estirar
트랙 헤더에 포커스가 있으면 트랙 삭제, 리전 선택 시 리전 삭제|Delete the focused track header or selected region|删除当前轨道或所选片段|フォーカス中のトラックまたは選択リージョンを削除|Eliminar la pista activa o la región seleccionada
편곡 오토메이션 열기|Open arrangement automation|打开编曲自动化|アレンジのオートメーションを開く|Abrir automatización del arreglo
바운스 · 선택 리전을 WAV로 변환|Bounce selected regions to WAV|将所选片段渲染为 WAV|選択リージョンを WAV にバウンス|Renderizar regiones seleccionadas a WAV
선택 노트 또는 MIDI 리전 반음 이동|Transpose selected notes or MIDI regions by a semitone|将所选音符或 MIDI 片段移调半音|選択ノートまたは MIDI リージョンを半音移調|Transponer un semitono las notas o regiones MIDI seleccionadas
선택 노트 또는 MIDI 리전 옥타브 이동|Transpose selected notes or MIDI regions by an octave|将所选音符或 MIDI 片段移调八度|選択ノートまたは MIDI リージョンを1オクターブ移調|Transponer una octava las notas o regiones MIDI seleccionadas
지나간 노트 삭제|Erase notes while dragging|拖动经过的音符会被擦除|ドラッグでなぞったノートを削除|Borrar notas al arrastrar
오른쪽 버튼+드래그|Right-click and drag|右键拖动|右ボタンを押してドラッグ|Clic derecho y arrastrar
선택한 피아노롤 노트 삭제|Delete selected piano-roll notes|删除选中的钢琴卷帘音符|選択したピアノロールノートを削除|Eliminar notas seleccionadas del piano roll
노트 추가 선택|Add notes to selection|追加选择音符|ノートを追加選択|Añadir notas a la selección
노트 복사|Copy notes|复制音符|ノートをコピー|Copiar notas
흰건반|White keys|白键|白鍵|Teclas blancas
검은건반|Black keys|黑键|黒鍵|Teclas negras
컴퓨터 건반 옥타브 내림 / 올림|Shift computer keyboard down or up an octave|将电脑键盘降低或升高一个八度|PC キーボードのオクターブを上下する|Bajar o subir una octava en el teclado
프로젝트 저장|Save project|保存项目|プロジェクトを保存|Guardar proyecto
실행취소 / 다시 실행|Undo / Redo|撤销／重做|取り消し／やり直し|Deshacer / Rehacer
스텝 시퀀서 세로 확대·축소|Zoom step sequencer vertically|垂直缩放步进音序器|ステップシーケンサーを縦に拡大・縮小|Cambiar el zoom vertical del secuenciador
Windows에서 Win 조합이 시스템 단축키로 동작하면 Alt로 대신할 수 있습니다. 건반은 한글·영문 입력 상태에 관계없이 키의 위치를 기준으로 연주합니다.|If Windows reserves a Win shortcut, use Alt instead. The keyboard plays by physical key position regardless of the input language.|如果 Windows 占用了 Win 快捷键，可用 Alt 替代。无论输入语言如何，键盘按物理键位演奏。|Windows が Win キーの組み合わせをシステムに使う場合は Alt で代用できます。鍵盤は入力言語にかかわらず物理キーの位置で演奏します。|Si Windows reserva un atajo con Win, usa Alt en su lugar. El teclado se toca según la posición física de las teclas, sin importar el idioma de entrada.
help-updates|Open multiple desktop editors and resize or move them independently. Region trimming keeps the waveform and notes at a constant scale. Right-click or drag to organize My Samples. Shared projects open directly. This release also adds live MIDI recording display, sustain, timing offsets, drum multisampling, and color themes.|可以同时打开多个桌面编辑器，分别移动和调整大小。修剪片段时，波形和音符比例保持不变。可用右键或拖动整理采样。共享项目可直接打开。本版还新增实时 MIDI 录音显示、延音、时序偏移、鼓组多重采样和配色主题。|複数のデスクトップエディターを同時に開き、個別に移動・サイズ変更できます。トリム中も波形やノートの倍率は一定です。マイサンプルは右クリックやドラッグで整理できます。共有プロジェクトは直接開きます。リアルタイム MIDI 録音表示、サステイン、タイミングオフセット、ドラムマルチサンプラー、カラーテーマも追加しました。|Abre varios editores de escritorio y muévelos o cambia su tamaño por separado. Al recortar regiones se mantiene la escala de las ondas y notas. Organiza Mis muestras con clic derecho o arrastrando. Los proyectos compartidos se abren directamente. También se añadieron la visualización de grabación MIDI en directo, el sustain, los desfases, el multimuestreo de batería y los temas de color.
help-first-beat|In the Step Sequencer, activate KICK steps 1, 5, 9, and 13, then press Play. Press a filled step again to remove its note. Choose the pattern to edit at the top.|在步进音序器中启用 KICK 的第 1、5、9、13 步，然后点击播放。再次点击已填充的步可删除音符。在顶部选择要编辑的样式。|ステップシーケンサーで KICK の1・5・9・13をオンにして再生します。オンのステップをもう一度押すとノートを削除できます。上部で編集するパターンを選びます。|Activa los pasos 1, 5, 9 y 13 de KICK en el secuenciador y pulsa Reproducir. Pulsa otra vez un paso activo para borrar la nota. Selecciona arriba el patrón que quieras editar.
help-roll|Edit pitch and note length in the Piano Roll. Use Step Edit to set pitch, rolls and other values per step. In the Slicer, choose a track, splitting mode and slice count, and adjust pitch or level. Apply slices to play them with the pads or keyboard.|在钢琴卷帘中编辑音高和音长，在步进编辑中为各步设置音高和连击。在切片器中选择轨道、切分方式及数量，并调整音高与音量。应用切片后可用打击垫或键盘演奏。|ピアノロールで音程と長さを編集します。ステップエディットではステップごとにピッチやロールを設定できます。スライサーでトラック、分割方式、数、ピッチとレベルを指定します。スライスを適用するとパッドや鍵盤で演奏できます。|Edita la altura y la duración en el piano roll. Usa Step Edit para ajustar la altura y las repeticiones de cada paso. En el cortador, elige una pista, el método y la cantidad de cortes, y ajusta la altura o el nivel. Aplica los cortes para tocarlos con los pads o el teclado.
help-arrange|Select a pattern and press Input to place its regions. On desktop, double-click empty space on an instrument track to add a MIDI region. Double-click a MIDI region or use its context menu to open the Piano Roll. Delete regions from the context menu or with Backspace. Drop audio files onto a track, or choose Import Audio to import WAV, MP3 or audio from video.|选择样式并点击输入以放置片段。在桌面端，双击乐器轨道的空白处可添加 MIDI 片段。双击 MIDI 片段或通过右键菜单打开钢琴卷帘。可通过右键菜单或 Backspace 删除片段。将音频文件拖到轨道，或使用 Import Audio 导入 WAV、MP3 或视频音频。|パターンを選んで「入力」を押すとリージョンを配置できます。デスクトップでは楽器トラックの空欄をダブルクリックして MIDI リージョンを追加します。リージョンのダブルクリックまたは右クリックメニューでピアノロールを開きます。右クリックメニューまたは Backspace で削除できます。オーディオをトラックにドロップするか、Import Audio で WAV、MP3、動画の音声を読み込みます。|Elige un patrón y pulsa Entrada para colocar sus regiones. En escritorio, haz doble clic en un espacio vacío de una pista de instrumento para añadir una región MIDI. Abre el piano roll con doble clic en la región MIDI o desde su menú contextual. Elimina regiones desde el menú o con Retroceso. Arrastra archivos a una pista o usa Import Audio para importar WAV, MP3 o audio de vídeo.
help-mixer|Use the Mixer to adjust each track’s EQ, compressor and six inserts. Insert Mix ranges from dry at 0% to fully wet at 100%. Set the reverb and delay sends per track, and choose the room and delay division for the shared buses.|在混音器中调整各轨道的均衡器、压缩器和六个插入效果。插入效果的混合度为 0% 时是原声，100% 时是效果声。各轨道可单独调整混响和延迟发送，共享总线使用统一的空间类型和延迟节拍。|ミキサーでトラックごとの EQ、コンプレッサー、6つのインサートを調整します。Mix は0%で原音、100%でエフェクト音です。リバーブとディレイのセンド量はトラックごと、空間タイプとディレイの拍は共有バスで設定します。|Usa el mezclador para ajustar el EQ, el compresor y los seis insertos de cada pista. La mezcla de un inserto va del 0% de señal seca al 100% de efecto. Ajusta los envíos por pista y el espacio y la división del retardo en los buses compartidos.
help-record|REC records MIDI or audio on the selected track. LIVE captures the master output, including effects changes made during the performance. Stop recording to download the WAV.|REC 在所选轨道录制 MIDI 或音频。LIVE 录制主输出，包括演奏时对效果的调整。停止录音即可下载 WAV。|REC は選択トラックの MIDI またはオーディオを録音します。LIVE は演奏中のエフェクト操作を含むマスター出力を録音します。録音を停止すると WAV をダウンロードできます。|REC graba MIDI o audio en la pista seleccionada. LIVE captura la salida máster, incluidos los cambios de efectos durante la interpretación. Detén la grabación para descargar el WAV.
help-export|Use Save to store an editable project and Open to load it again. The export menu offers WAV, MP3 at 192 kbps, stems as a ZIP of WAV files, and MIDI with notes and tempo. Choose a file name and destination in the browser’s save dialog. Browsers without that dialog download the file directly.|使用保存保留可编辑项目，使用打开重新载入。导出支持 WAV、192 kbps 的 MP3、WAV 分轨 ZIP，以及包含音符和速度的 MIDI。在浏览器的保存窗口选择文件名和位置。不支持保存窗口的浏览器会直接下载。|「保存」で編集可能なプロジェクトを保存し、「開く」で再度読み込みます。WAV、192 kbps MP3、WAV のステム ZIP、ノートとテンポを含む MIDI を書き出せます。ブラウザーの保存画面でファイル名と場所を選びます。保存画面が使えない場合は直接ダウンロードします。|Usa Guardar para conservar un proyecto editable y Abrir para cargarlo de nuevo. Exporta WAV, MP3 a 192 kbps, pistas WAV en ZIP o MIDI con notas y tempo. Elige el nombre y la ubicación en el cuadro de guardado del navegador. Si no está disponible, se descarga directamente.`.split('\n').map(row => {
  const [source, ...translations] = row.split('|');
  return [source, translations];
 }));

 const builtIn={en:0,zh:1,ja:2,es:3};
 const column=builtIn[language]??0;
 let displayLanguage=language==='zh'?'zh-Hans':Object.hasOwn(builtIn,language)?language:'en';
 const translated=new Map();
 const originals=new WeakMap(),attributeSources=new WeakMap();
 const skip='script,style,textarea,[contenteditable],[translate="no"],code,pre,#ngVisitorChatMessages,[data-library-sample],.region-label,.mixer-track-name:not([data-mixer-select="stereo-out"])';
 const attributes=['title','aria-label','placeholder'];
 const localizedTitle=title=>language==='zh'?title.replace(/niemi\s*loops?/ig,'你妈妈'):title;
 function translate(source) {
  const match=source.match(/^(\s*[\[＋+▶■●↺−-]*\s*)(.*?)(\s*[\]·+]*\s*)$/su);
  if(!match)return source;
  const [,prefix,key,suffix]=match;
  const row=labels.get(key);
  if(row)return prefix+(translated.get(key)??row[column])+suffix;
  const pattern=key.match(/^(패턴|마디|박)\s*(\d+)$/u);
  if(pattern)return prefix+labels.get(pattern[1])[column]+' '+pattern[2]+suffix;
  const quantity=key.match(/^(\d+)\s*(마디|박)$/u);
  if(quantity)return prefix+quantity[1]+' '+labels.get(quantity[2])[column]+suffix;
  const power=key.match(/^(.*?)\s+(ON|OFF)$/u);
  if(power&&labels.has(power[1]))return prefix+labels.get(power[1])[column]+' '+power[2]+suffix;
  return source;
 }
 function updateText(node) {
  const parent=node.parentElement;
  if(!parent||parent.closest(skip))return;
  const previous=originals.get(node);
  const source=previous&&previous.result===node.data?previous.source:node.data;
  const result=parent.matches('.design-logo')?localizedTitle(source):translate(source);
  if(result===node.data)return;
  if(parent.matches('option:not([value])'))parent.value=parent.value;
  originals.set(node,{source,result});
  node.data=result;
 }
 function updateAttributes(element) {
  if(element.closest(skip))return;
  const copy=element.dataset.studioCopy;
  if(labels.has(copy)){
   const result=translated.get(copy)??labels.get(copy)[column];
   if(element.textContent!==result)element.textContent=result;
  }
  for(const key of attributes){
   const value=element.getAttribute(key);
   if(value===null)continue;
   const previous=attributeSources.get(element)?.[key];
   const source=previous&&previous.result===value?previous.source:value;
   const result=translate(source);
   if(result===value)continue;
   const strings=attributeSources.get(element)??{};
   strings[key]={source,result};
   attributeSources.set(element,strings);
   element.setAttribute(key,result);
  }
 }
 function visit(node) {
  if(node.nodeType===3){updateText(node);return}
  if(node.nodeType!==1||node.matches(skip))return;
  updateAttributes(node);
  const tree=node.ownerDocument.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  for(let child=tree.nextNode();child;child=tree.nextNode()){
   if(child.nodeType===3)updateText(child);
   else updateAttributes(child);
  }
 }
 const localized=new WeakSet();
 function updateTitle(doc){
  if(language==='zh'&&doc.title!==localizedTitle(doc.title))doc.title=localizedTitle(doc.title);
 }
 function observe(doc) {
  if(!doc?.body||localized.has(doc))return;
  localized.add(doc);
  doc.documentElement.lang=displayLanguage;
  updateTitle(doc);
  visit(doc.body);
  new MutationObserver(records=>{
   for(const record of records){
    if(record.type==='attributes')updateAttributes(record.target);
    else if(record.type==='characterData')updateText(record.target);
    else record.addedNodes.forEach(visit);
   }
  }).observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  if(language==='zh'&&doc.head)new MutationObserver(()=>updateTitle(doc)).observe(doc.head,{subtree:true,childList:true,characterData:true});
  doc.addEventListener('load',event=>{
   if(event.target.tagName==='IFRAME'){
    const child=event.target.contentDocument;
    if(child)observe(child);
   }
  },true);
 }
 window.niemiLocalizeDocument=observe;
 observe(document);

 // Browser-provided, on-device translation for other available languages.
 if(Object.hasOwn(builtIn,language)||!globalThis.Translator)return;
 const options={sourceLanguage:'en',targetLanguage:language};
 let started=false;
 async function enableDeviceTranslation(fromGesture) {
  if(started)return;
  try{
   const availability=await Translator.availability(options);
   if(started||availability==='unavailable'||availability==='downloadable'&&!fromGesture)return;
   started=true;
   const translator=await Translator.create(options);
   for(const [source,[english]] of labels){
    try{translated.set(source,await translator.translate(english))}catch(_){break}
   }
   if(!translated.size)return;
   displayLanguage=language;
   const refresh=doc=>{
    doc.documentElement.lang=displayLanguage;
    visit(doc.body);
    doc.querySelectorAll('iframe').forEach(frame=>{
     if(frame.contentDocument?.body)refresh(frame.contentDocument);
    });
   };
   refresh(document);
  }catch(_){}
 }
 void enableDeviceTranslation(false);
 document.addEventListener('click',()=>void enableDeviceTranslation(true),{once:true,capture:true});
})();
