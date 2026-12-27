# Please check these game translations

You are the second reviewer. Another AI translated the text of a free, blocky running-and-jumping browser game (in the style of Minecraft) from English. Many players are children. Please check every line in all 4 languages: ja = Japanese, es = Spanish (Latin American, tú), zh = Simplified Chinese, ko = Korean.

Look for: wrong meaning, unnatural or stiff wording, words a child wouldn't know, the same thing called by different names, and Minecraft words that differ from the official ones in that language. Take extra care with the seizure warning (lines 69, 103, 104, 106).

Rules:
- {n} is a number. {1} {2} are the first and second number, for languages that say them in another order. Keep every one of them, and keep the emoji and arrows.
- Buttons and the "canvas" lines have little room: keep them short.
- On the "canvas" lines, "SPACE" is drawn as a key, with a line like "TO JUMP" right after it, so the two must read well together: [SPACE] TO JUMP. "TAP TO…" and "HOLD TO…" are whole lines, for touch screens.
- "Level" means a stage of the game. "Free move" is a part where you walk by yourself instead of running automatically.
- Keep the English in brackets at the end of the seizure line.

Answer with only a JSON list of the lines you would change, and nothing for lines that are fine:
[{ "lang": "ja", "n": 12, "text": "the better translation", "why": "short reason in English" }]


## Words on the page

1. Tutorial
   - ja: あそびかた
   - es: Tutorial
   - zh: 教程
   - ko: 튜토리얼
2. Home
   - ja: ホーム
   - es: Inicio
   - zh: 首页
   - ko: 홈
3. Play
   - ja: プレイ
   - es: Jugar
   - zh: 开始游戏
   - ko: 플레이
4. Shared Levels
   - ja: みんなのステージ
   - es: Niveles de todos
   - zh: 大家的关卡
   - ko: 모두의 레벨
5. Me
   - ja: マイページ
   - es: Yo
   - zh: 我的
   - ko: 내 정보
6. Shop
   - ja: ショップ
   - es: Tienda
   - zh: 商店
   - ko: 상점
7. Mystery Box
   - ja: ミステリーボックス
   - es: Caja misteriosa
   - zh: 神秘盒子
   - ko: 미스터리 상자
8. Cat Box
   - ja: ネコボックス
   - es: Caja gatuna
   - zh: 猫咪盒子
   - ko: 고양이 상자
9. My Levels
   - ja: マイステージ
   - es: Mis niveles
   - zh: 我的关卡
   - ko: 내 레벨
10. More
   - ja: もっと
   - es: Más
   - zh: 更多
   - ko: 더 보기
11. Art
   - ja: アート
   - es: Arte
   - zh: 美术
   - ko: 그림
12. Music
   - ja: 音楽
   - es: Música
   - zh: 音乐
   - ko: 음악
13. Pictures
   - ja: 画像
   - es: Imágenes
   - zh: 图片
   - ko: 사진
14. Mode:
   - ja: 難易度：
   - es: Modo:
   - zh: 难度：
   - ko: 난이도:
15. Noob
   - ja: はじめて
   - es: Novato
   - zh: 新手
   - ko: 초보
16. Easy
   - ja: かんたん
   - es: Fácil
   - zh: 简单
   - ko: 쉬움
17. Normal
   - ja: ふつう
   - es: Normal
   - zh: 普通
   - ko: 보통
18. Hard
   - ja: むずかしい
   - es: Difícil
   - zh: 困难
   - ko: 어려움
19. Pro
   - ja: プロ
   - es: Pro
   - zh: 高手
   - ko: 프로
20. Levels
   - ja: ステージ
   - es: Niveles
   - zh: 关卡
   - ko: 레벨
21. Search levels
   - ja: ステージを検索
   - es: Buscar niveles
   - zh: 搜索关卡
   - ko: 레벨 검색
22. Start
   - ja: スタート
   - es: Empezar
   - zh: 开始
   - ko: 시작
23. Skip to level
   - ja: このステージへ
   - es: Ir a este nivel
   - zh: 跳到这一关
   - ko: 이 레벨로 가기
24. Locked
   - ja: ロック中
   - es: Bloqueado
   - zh: 未解锁
   - ko: 잠김
25. Beat levels {n} to {n} to open levels {n} to {n}
   - ja: ステージ{1}〜{2}をクリアすると、{3}〜{4}が開きます
   - es: Supera los niveles {1} a {2} para abrir los niveles {3} a {4}
   - zh: 通过第{1}至{2}关，即可解锁第{3}至{4}关
   - ko: 레벨 {1}~{2}을 깨면 레벨 {3}~{4}이 열려요
26. Finish one level and it leads straight into the next. Diamonds add up across the whole run.
   - ja: クリアするとそのまま次のステージへ。集めたダイヤは続けて加算されます。
   - es: Al terminar un nivel pasas directo al siguiente. Los diamantes se van sumando durante toda la partida.
   - zh: 通过一关后会直接进入下一关，整个过程中收集的钻石会一直累加。
   - ko: 레벨을 끝내면 바로 다음 레벨로 이어져요. 다이아몬드는 계속 쌓여요.
27. Browse
   - ja: 見てみる
   - es: Explorar
   - zh: 去看看
   - ko: 둘러보기
28. Endless & 📅 Daily
   - ja: エンドレス＆📅 デイリー
   - es: Sin fin y 📅 Diario
   - zh: 无尽模式和📅 每日关卡
   - ko: 무한 모드 & 📅 매일 레벨
29. Endless
   - ja: エンドレス
   - es: Sin fin
   - zh: 无尽模式
   - ko: 무한 모드
30. The world changes every {n} blocks. No save points!
   - ja: {n}ブロックごとに世界が変わる。セーブポイントなし！
   - es: El mundo cambia cada {n} bloques. ¡Sin puntos de guardado!
   - zh: 每{n}格换一个世界。没有存档点！
   - ko: {n}블록마다 세계가 바뀌어요. 저장 지점 없음!
31. best {n} blocks
   - ja: ベスト {n}ブロック
   - es: récord: {n} bloques
   - zh: 最佳 {n}格
   - ko: 최고 {n}블록
32. Daily level
   - ja: デイリーステージ
   - es: Nivel diario
   - zh: 每日关卡
   - ko: 매일 레벨
33. A new level every day
   - ja: 毎日新しいステージ
   - es: Un nivel nuevo cada día
   - zh: 每天都有新关卡
   - ko: 매일 새로운 레벨
34. done today ✓
   - ja: 今日はクリア済み ✓
   - es: hecho hoy ✓
   - zh: 今天已完成 ✓
   - ko: 오늘 완료 ✓
35. done ✓
   - ja: 達成 ✓
   - es: hecho ✓
   - zh: 已完成 ✓
   - ko: 완료 ✓
36. +{n} coins
   - ja: +{n}コイン
   - es: +{n} monedas
   - zh: +{n}金币
   - ko: +{n}코인
37. Daily task:
   - ja: 今日のミッション：
   - es: Misión del día:
   - zh: 今日任务：
   - ko: 오늘의 미션:
38. Grab {n} diamonds
   - ja: ダイヤを{n}個集める
   - es: Recoge {n} diamantes
   - zh: 收集{n}颗钻石
   - ko: 다이아몬드 {n}개 모으기
39. Streak:
   - ja: 連続記録：
   - es: Racha:
   - zh: 连续天数：
   - ko: 연속 기록:
40. {n} days
   - ja: {n}日
   - es: {n} días
   - zh: {n}天
   - ko: {n}일
41. {n} day
   - ja: {n}日
   - es: {n} día
   - zh: {n}天
   - ko: {n}일
42. (finish the daily level each day)
   - ja: （毎日デイリーステージをクリアしよう）
   - es: (termina el nivel diario cada día)
   - zh: （每天完成每日关卡）
   - ko: (매일 레벨을 날마다 깨 보세요)
43. next reward at {n} days: {n} megacoins
   - ja: 次のごほうびは{1}日目：メガコイン{2}枚
   - es: próximo premio a los {1} días: {2} megamonedas
   - zh: 第{1}天的下一个奖励：{2}枚超级金币
   - ko: 다음 보상은 {1}일째: 메가코인 {2}개
44. next reward at {n} days: {n} coins
   - ja: 次のごほうびは{1}日目：コイン{2}枚
   - es: próximo premio a los {1} días: {2} monedas
   - zh: 第{1}天的下一个奖励：{2}枚金币
   - ko: 다음 보상은 {1}일째: 코인 {2}개
45. you: {n} attempts
   - ja: あなた：挑戦{n}回
   - es: tú: {n} intentos
   - zh: 你：尝试{n}次
   - ko: 나: 도전 {n}번
46. you: {n} attempt
   - ja: あなた：挑戦{n}回
   - es: tú: {n} intento
   - zh: 你：尝试{n}次
   - ko: 나: 도전 {n}번
47. Level {n} of {n}
   - ja: ステージ {1}／{2}
   - es: Nivel {1} de {2}
   - zh: 第{1}关／共{2}关
   - ko: 레벨 {1}/{2}
48. {n} carried over
   - ja: 引きつぎ {n}
   - es: {n} acumulados
   - zh: 累计带入 {n}
   - ko: 이어받은 수 {n}
49. Attempt {n}
   - ja: 挑戦 {n}回目
   - es: Intento {n}
   - zh: 第{n}次尝试
   - ko: {n}번째 도전
50. Pause
   - ja: ポーズ
   - es: Pausa
   - zh: 暂停
   - ko: 일시정지
51. Paused
   - ja: ポーズ中
   - es: En pausa
   - zh: 已暂停
   - ko: 일시정지됨
52. Pause (P or Esc)
   - ja: ポーズ（PかEsc）
   - es: Pausa (P o Esc)
   - zh: 暂停（P 或 Esc）
   - ko: 일시정지 (P 또는 Esc)
53. Resume
   - ja: つづける
   - es: Continuar
   - zh: 继续
   - ko: 계속하기
54. Fullscreen
   - ja: 全画面
   - es: Pantalla completa
   - zh: 全屏
   - ko: 전체 화면
55. JUMP
   - ja: ジャンプ
   - es: SALTAR
   - zh: 跳
   - ko: 점프
56. Boost
   - ja: ブースト
   - es: Impulso
   - zh: 加速
   - ko: 부스트
57. Edit
   - ja: 編集
   - es: Editar
   - zh: 编辑
   - ko: 편집
58. Tap the screen, press SPACE or ▲ to jump. Hold to keep jumping. In a free-move zone, steer with ◀ ▶ or the arrow keys.
   - ja: 画面をタップ、またはスペースキーか▲でジャンプ。長押しで連続ジャンプ。自由移動ゾーンでは◀ ▶か矢印キーで動けます。
   - es: Toca la pantalla o pulsa ESPACIO o ▲ para saltar. Mantén pulsado para seguir saltando. En las zonas de movimiento libre, muévete con ◀ ▶ o las flechas.
   - zh: 点击屏幕，或按空格键或 ▲ 跳跃。按住可以连续跳。在自由移动区，用 ◀ ▶ 或方向键移动。
   - ko: 화면을 누르거나 스페이스 또는 ▲를 눌러 점프하세요. 길게 누르면 계속 점프해요. 자유 이동 구역에서는 ◀ ▶나 방향키로 움직여요.
59. You: {n} attempts
   - ja: あなた：挑戦{n}回
   - es: Tú: {n} intentos
   - zh: 你：尝试{n}次
   - ko: 나: 도전 {n}번
60. You: {n} attempt
   - ja: あなた：挑戦{n}回
   - es: Tú: {n} intento
   - zh: 你：尝试{n}次
   - ko: 나: 도전 {n}번
61. Everyone: {n} attempts
   - ja: みんな：挑戦{n}回
   - es: Todos: {n} intentos
   - zh: 所有人：尝试{n}次
   - ko: 모두: 도전 {n}번
62. Everyone: {n} attempt
   - ja: みんな：挑戦{n}回
   - es: Todos: {n} intento
   - zh: 所有人：尝试{n}次
   - ko: 모두: 도전 {n}번
63. {n} wins
   - ja: クリア{n}回
   - es: {n} victorias
   - zh: 通关{n}次
   - ko: 성공 {n}번
64. {n} win
   - ja: クリア{n}回
   - es: {n} victoria
   - zh: 通关{n}次
   - ko: 성공 {n}번
65. Ghost: on
   - ja: ゴースト：オン
   - es: Fantasma: sí
   - zh: 幽灵：开
   - ko: 유령: 켜짐
66. Ghost: off
   - ja: ゴースト：オフ
   - es: Fantasma: no
   - zh: 幽灵：关
   - ko: 유령: 꺼짐
67. Special effects: full
   - ja: 画面効果：すべて
   - es: Efectos especiales: todos
   - zh: 特效：全部
   - ko: 특수 효과: 전체
68. Special effects: low
   - ja: 画面効果：ひかえめ
   - es: Efectos especiales: pocos
   - zh: 特效：较少
   - ko: 특수 효과: 적게
69. Low: no flashing or shaking
   - ja: ひかえめ：点滅やゆれなし
   - es: Pocos: sin destellos ni temblores
   - zh: 较少：没有闪烁和晃动
   - ko: 적게: 번쩍임과 흔들림 없음
70. Turn your phone sideways to play full screen
   - ja: スマホを横にすると全画面で遊べます
   - es: Gira el teléfono de lado para jugar en pantalla completa
   - zh: 把手机横过来即可全屏游玩
   - ko: 휴대폰을 옆으로 돌리면 전체 화면으로 할 수 있어요
71. Level Complete!
   - ja: ステージクリア！
   - es: ¡Nivel completado!
   - zh: 过关！
   - ko: 레벨 완료!
72. You Finished!
   - ja: 全ステージクリア！
   - es: ¡Lo terminaste todo!
   - zh: 全部通关！
   - ko: 모두 끝냈어요!
73. Creative: level done!
   - ja: クリエイティブ：クリア！
   - es: Creativo: ¡nivel terminado!
   - zh: 创造模式：过关！
   - ko: 크리에이티브: 레벨 완료!
74. Creative mode doesn't give coins or badges.
   - ja: クリエイティブモードではコインやバッジはもらえません。
   - es: El modo creativo no da monedas ni insignias.
   - zh: 创造模式不会获得金币或徽章。
   - ko: 크리에이티브 모드에서는 코인이나 배지를 받지 않아요.
75. NEW BEST! You beat your ghost! +{n} coins
   - ja: 新記録！自分のゴーストに勝った！ +{n}コイン
   - es: ¡NUEVO RÉCORD! ¡Le ganaste a tu fantasma! +{n} monedas
   - zh: 新纪录！你战胜了自己的幽灵！+{n}金币
   - ko: 최고 기록! 내 유령을 이겼어요! +{n}코인
76. You won another gift!
   - ja: プレゼントをもう1つゲット！
   - es: ¡Ganaste otro regalo!
   - zh: 你又赢得一份礼物！
   - ko: 선물을 하나 더 받았어요!
77. Score: {n}
   - ja: スコア：{n}
   - es: Puntos: {n}
   - zh: 得分：{n}
   - ko: 점수: {n}
78. Best: {n}
   - ja: ベスト：{n}
   - es: Récord: {n}
   - zh: 最佳：{n}
   - ko: 최고: {n}
79. +{n} megacoins
   - ja: +{n}メガコイン
   - es: +{n} megamonedas
   - zh: +{n}超级金币
   - ko: +{n}메가코인
80. Diamonds turn into coins in official levels
   - ja: 公式ステージではダイヤがコインになります
   - es: En los niveles oficiales, los diamantes se convierten en monedas
   - zh: 在官方关卡中，钻石会变成金币
   - ko: 공식 레벨에서는 다이아몬드가 코인이 돼요
81. Run total: {n} 💎
   - ja: 合計：{n} 💎
   - es: Total de la partida: {n} 💎
   - zh: 总计：{n} 💎
   - ko: 전체 합계: {n} 💎
82. {n} to go
   - ja: 残り{n}ステージ
   - es: faltan {n}
   - zh: 还剩{n}关
   - ko: {n}개 남음
83. all {n} levels!
   - ja: 全{n}ステージ制覇！
   - es: ¡los {n} niveles!
   - zh: {n}关全部完成！
   - ko: {n}개 레벨 모두 완료!
84. Next level
   - ja: 次のステージ
   - es: Siguiente nivel
   - zh: 下一关
   - ko: 다음 레벨
85. Play again
   - ja: もう一度
   - es: Jugar otra vez
   - zh: 再玩一次
   - ko: 다시 하기
86. Open your gift
   - ja: プレゼントを開ける
   - es: Abre tu regalo
   - zh: 打开礼物
   - ko: 선물 열기
87. Share it
   - ja: 公開する
   - es: Compartir
   - zh: 分享
   - ko: 공유하기
88. Your shield saved you!
   - ja: シールドが守ってくれた！
   - es: ¡Tu escudo te salvó!
   - zh: 盾牌救了你！
   - ko: 방패가 지켜 줬어요!
89. Checkpoint!
   - ja: チェックポイント！
   - es: ¡Punto de control!
   - zh: 到达检查点！
   - ko: 체크포인트!
90. The boss portal is open!
   - ja: ボスのポータルが開いた！
   - es: ¡El portal del jefe está abierto!
   - zh: Boss传送门打开了！
   - ko: 보스 포털이 열렸어요!
91. Boss beaten! Back to the level: there's more ahead
   - ja: ボス撃破！ステージはまだ続くよ
   - es: ¡Jefe derrotado! De vuelta al nivel: aún queda camino
   - zh: 打败Boss了！回到关卡，前面还有路
   - ko: 보스를 이겼어요! 레벨은 아직 더 남았어요
92. Wings off!
   - ja: つばさ終了！
   - es: ¡Se acabaron las alas!
   - zh: 翅膀消失了！
   - ko: 날개가 사라졌어요!
93. Too slow! The blocks glitched again
   - ja: おそい！ブロックがまたバグった
   - es: ¡Muy lento! Los bloques fallaron otra vez
   - zh: 太慢了！方块又出故障了
   - ko: 너무 늦었어요! 블록이 또 고장 났어요
94. FAKE! That was a clone 🪞
   - ja: ニセモノ！分身だった 🪞
   - es: ¡FALSO! Era un clon 🪞
   - zh: 假的！那是分身 🪞
   - ko: 가짜! 분신이었어요 🪞
95. A ZOMBIE! Stomp it {n} times!
   - ja: ゾンビだ！{n}回ふみつけろ！
   - es: ¡UN ZOMBI! ¡Písalo {n} veces!
   - zh: 有僵尸！踩它{n}次！
   - ko: 좀비다! {n}번 밟으세요!
96. BOSS: THE GIANT VACUUM!
   - ja: ボス：巨大そうじ機！
   - es: JEFE: ¡LA ASPIRADORA GIGANTE!
   - zh: BOSS：巨型吸尘器！
   - ko: 보스: 거대 청소기!
97. You beat the giant vacuum!
   - ja: 巨大そうじ機を倒した！
   - es: ¡Venciste a la aspiradora gigante!
   - zh: 你打败了巨型吸尘器！
   - ko: 거대 청소기를 이겼어요!
98. You're TINY! Find the way through to the Grow potion
   - ja: 小さくなった！大きくなる薬を探して進もう
   - es: ¡Eres DIMINUTO! Encuentra el camino hasta la poción de crecer
   - zh: 你变小了！找到通往变大药水的路
   - ko: 아주 작아졌어요! 커지는 물약까지 가는 길을 찾으세요
99. Big again!
   - ja: 元の大きさに戻った！
   - es: ¡Grande otra vez!
   - zh: 又变大了！
   - ko: 다시 커졌어요!
100. You missed the Grow potion!
   - ja: 大きくなる薬を取りのがした！
   - es: ¡Se te pasó la poción de crecer!
   - zh: 你错过了变大药水！
   - ko: 커지는 물약을 놓쳤어요!
101. You ate a golden apple! It will save you once
   - ja: 金のリンゴを食べた！1回だけ守ってくれる
   - es: ¡Comiste una manzana dorada! Te salvará una vez
   - zh: 你吃了金苹果！它会救你一次
   - ko: 황금 사과를 먹었어요! 한 번 지켜 줄 거예요
102. The sculk sensor heard you!
   - ja: スカルクセンサーに聞かれた！
   - es: ¡El sensor de sculk te oyó!
   - zh: 幽匿感测体听到你了！
   - ko: 스컬크 감지체가 소리를 들었어요!
103. Seizure warning
   - ja: 光の点滅にご注意ください
   - es: Aviso de convulsiones
   - zh: 光敏性癫痫警告
   - ko: 발작 주의
104. Flashing and moving lights may cause seizures.
   - ja: 光の点滅や動きにより、発作が起こることがあります。 (Flashing and moving lights may cause seizures.)
   - es: Las luces intermitentes y en movimiento pueden causar convulsiones. (Flashing and moving lights may cause seizures.)
   - zh: 闪烁和移动的光线可能引发癫痫。 (Flashing and moving lights may cause seizures.)
   - ko: 번쩍이거나 움직이는 빛은 발작을 일으킬 수 있습니다. (Flashing and moving lights may cause seizures.)
105. Continue
   - ja: このまま続ける
   - es: Continuar
   - zh: 继续
   - ko: 계속하기
106. Turn off flashing
   - ja: 点滅をオフにする
   - es: Quitar los destellos
   - zh: 关闭闪烁
   - ko: 번쩍임 끄기
107. Please read!
   - ja: 必ずお読みください！
   - es: ¡Lee esto, por favor!
   - zh: 请务必阅读！
   - ko: 꼭 읽어 주세요!
108. Back
   - ja: もどる
   - es: Atrás
   - zh: 返回
   - ko: 뒤로
109. Controls
   - ja: 操作方法
   - es: Controles
   - zh: 操作方法
   - ko: 조작 방법
110. Moving and jumping
   - ja: 移動とジャンプ
   - es: Moverse y saltar
   - zh: 移动和跳跃
   - ko: 움직이기와 점프
111. Stuff to grab
   - ja: 集めるもの
   - es: Cosas para recoger
   - zh: 可以收集的东西
   - ko: 모을 것들
112. Dangers
   - ja: 危険なもの
   - es: Peligros
   - zh: 危险
   - ko: 위험한 것들
113. Shop and Level Maker
   - ja: ショップとステージ作り
   - es: Tienda y creador de niveles
   - zh: 商店和关卡编辑器
   - ko: 상점과 레벨 만들기
114. Upgrading gear
   - ja: 装備の強化
   - es: Mejorar el equipo
   - zh: 升级装备
   - ko: 장비 업그레이드
115. Page {n} of {n}
   - ja: {1}／{2}ページ
   - es: Página {1} de {2}
   - zh: 第{1}页／共{2}页
   - ko: {1}/{2}쪽
116. Next
   - ja: 次へ
   - es: Siguiente
   - zh: 下一页
   - ko: 다음
117. Back to menu
   - ja: メニューへ
   - es: Volver al menú
   - zh: 返回菜单
   - ko: 메뉴로 돌아가기
118. Play now!
   - ja: 今すぐ遊ぶ！
   - es: ¡Jugar ya!
   - zh: 马上开始！
   - ko: 지금 플레이!
119. Hold Space to keep jumping. You run by yourself, except in free-move zones: there, ◀ ▶ make you walk.
   - ja: スペースキーを長押しすると続けてジャンプ。キャラは自動で走ります。自由移動ゾーンでは◀ ▶で歩きます。
   - es: Mantén pulsado Espacio para seguir saltando. Corres solo, menos en las zonas de movimiento libre: ahí caminas con ◀ ▶.
   - zh: 按住空格键可以连续跳。角色会自动奔跑，但在自由移动区要用 ◀ ▶ 行走。
   - ko: 스페이스를 길게 누르면 계속 점프해요. 캐릭터는 저절로 달려요. 자유 이동 구역에서는 ◀ ▶로 걸어요.
120. Hold your finger down to keep jumping. You run by yourself, except in free-move zones: there, ◀ ▶ make you walk.
   - ja: 画面を長押しすると続けてジャンプ。キャラは自動で走ります。自由移動ゾーンでは◀ ▶で歩きます。
   - es: Mantén el dedo en la pantalla para seguir saltando. Corres solo, menos en las zonas de movimiento libre: ahí caminas con ◀ ▶.
   - zh: 按住屏幕可以连续跳。角色会自动奔跑，但在自由移动区要用 ◀ ▶ 行走。
   - ko: 화면을 길게 누르면 계속 점프해요. 캐릭터는 저절로 달려요. 자유 이동 구역에서는 ◀ ▶로 걸어요.
121. Press Space to jump over holes!
   - ja: スペースキーで穴を飛びこえよう！
   - es: ¡Pulsa Espacio para saltar los huecos!
   - zh: 按空格键跳过坑洞！
   - ko: 스페이스를 눌러 구멍을 뛰어넘으세요!
122. Tap the screen to jump over holes!
   - ja: 画面をタップして穴を飛びこえよう！
   - es: ¡Toca la pantalla para saltar los huecos!
   - zh: 点击屏幕跳过坑洞！
   - ko: 화면을 눌러 구멍을 뛰어넘으세요!
123. Grab diamonds 💎 as you go. Each one turns into {n} coins when you finish an official level. Look out for rods 🪄, pearls 🔮, eyes 👁 and keys 🔑 too!
   - ja: 進みながらダイヤ💎を集めよう。公式ステージをクリアすると1個が{n}コインに。ロッド🪄、パール🔮、アイ👁、カギ🔑も探してみよう！
   - es: Recoge diamantes 💎 por el camino. Cada uno se convierte en {n} monedas al terminar un nivel oficial. ¡Busca también varas 🪄, perlas 🔮, ojos 👁 y llaves 🔑!
   - zh: 一路收集钻石 💎。完成官方关卡后，每颗会变成{n}枚金币。也留意烈焰棒 🪄、珍珠 🔮、末影之眼 👁 和钥匙 🔑！
   - ko: 가면서 다이아몬드 💎를 모으세요. 공식 레벨을 끝내면 하나가 {n}코인이 돼요. 막대 🪄, 진주 🔮, 눈 👁, 열쇠 🔑도 찾아보세요!
124. Try not to get hit by spikes, lava, mobs and TNT!
   - ja: トゲ、溶岩、モブ、TNTに当たらないように！
   - es: ¡Que no te toquen los pinchos, la lava, los mobs ni la TNT!
   - zh: 别碰到尖刺、岩浆、怪物和TNT！
   - ko: 가시, 용암, 몹, TNT에 닿지 않게 조심하세요!
125. Spend your coins in the Shop on swords, shields, pets and more. Then build your own levels in the Level Maker!
   - ja: コインはショップで剣、シールド、ペットなどに使えます。ステージメーカーで自分のステージも作ってみよう！
   - es: Gasta tus monedas en la Tienda en espadas, escudos, mascotas y más. ¡Y luego haz tus propios niveles en el creador de niveles!
   - zh: 用金币在商店购买剑、盾牌、宠物等。然后在关卡编辑器里制作自己的关卡吧！
   - ko: 상점에서 코인으로 검, 방패, 반려동물 등을 사세요. 그리고 레벨 만들기에서 나만의 레벨을 만들어 보세요!
126. Better swords beat bosses faster: Stone ➜ Iron ➜ Diamond. A shield saves you from one mob hit.
   - ja: 強い剣ほどボスを早く倒せます：石 ➜ 鉄 ➜ ダイヤ。シールドはモブの攻撃を1回防ぎます。
   - es: Con mejores espadas vences antes a los jefes: Piedra ➜ Hierro ➜ Diamante. Un escudo te salva de un golpe de un mob.
   - zh: 剑越好，打败Boss越快：石 ➜ 铁 ➜ 钻石。盾牌可以帮你挡住怪物的一次攻击。
   - ko: 좋은 검일수록 보스를 빨리 이겨요: 돌 ➜ 철 ➜ 다이아몬드. 방패는 몹의 공격을 한 번 막아 줘요.
127. This was translated by AI, so there may be mistakes.
   - ja: AIによる翻訳のため、まちがいがあるかもしれません。
   - es: Traducido por IA: puede haber errores.
   - zh: 本页面由AI翻译，可能有错误。
   - ko: AI가 번역해서 틀린 곳이 있을 수 있어요.
128. Fix a translation
   - ja: 翻訳を直す
   - es: Corregir una traducción
   - zh: 纠正翻译
   - ko: 번역 고치기
129. Feedback
   - ja: ご意見
   - es: Comentarios
   - zh: 反馈
   - ko: 의견 보내기
130. What's your idea or problem?
   - ja: アイデアや困ったことを教えてください
   - es: ¿Qué idea o problema tienes?
   - zh: 你有什么想法或问题？
   - ko: 어떤 아이디어나 문제가 있나요?
131. Idea
   - ja: アイデア
   - es: Idea
   - zh: 想法
   - ko: 아이디어
132. Something's broken
   - ja: おかしいところがある
   - es: Algo no funciona
   - zh: 有地方出问题了
   - ko: 고장 난 곳이 있어요
133. I love this
   - ja: ここが好き
   - es: Me encanta esto
   - zh: 我喜欢这个
   - ko: 이게 정말 좋아요
134. Translation
   - ja: 翻訳
   - es: Traducción
   - zh: 翻译
   - ko: 번역
135. Type it here…
   - ja: ここに入力…
   - es: Escribe aquí…
   - zh: 在这里输入…
   - ko: 여기에 입력하세요…
136. Which words are wrong, and what should they say?
   - ja: どの言葉がまちがっていますか？正しくは？
   - es: ¿Qué palabras están mal y qué deberían decir?
   - zh: 哪些文字有误？应该怎么写？
   - ko: 어떤 말이 틀렸나요? 어떻게 바꿔야 할까요?
137. Please don't write your name, age or where you live.
   - ja: 名前、年齢、住んでいる場所は書かないでください。
   - es: Por favor, no escribas tu nombre, tu edad ni dónde vives.
   - zh: 请不要写你的姓名、年龄或住址。
   - ko: 이름, 나이, 사는 곳은 쓰지 마세요.
138. Send
   - ja: 送信
   - es: Enviar
   - zh: 发送
   - ko: 보내기
139. Sending…
   - ja: 送信中…
   - es: Enviando…
   - zh: 正在发送…
   - ko: 보내는 중…
140. ✓ Thanks!
   - ja: ✓ ありがとうございます！
   - es: ✓ ¡Gracias!
   - zh: ✓ 谢谢！
   - ko: ✓ 고마워요!
141. Type something first!
   - ja: 先に何か入力してください！
   - es: ¡Escribe algo primero!
   - zh: 请先输入内容！
   - ko: 먼저 내용을 입력하세요!
142. Please leave out web addresses, then send it again.
   - ja: URLを消してから、もう一度送ってください。
   - es: Quita las direcciones web y envíalo otra vez.
   - zh: 请删掉网址后再发送。
   - ko: 웹 주소를 지우고 다시 보내 주세요.
143. The robot check didn't work. Try again in a moment.
   - ja: ロボット確認に失敗しました。少し待ってからもう一度お試しください。
   - es: La comprobación contra robots falló. Inténtalo de nuevo en un momento.
   - zh: 机器人验证失败，请稍后再试。
   - ko: 로봇 확인에 실패했어요. 잠시 후 다시 해 보세요.
144. Lots of notes today! Saved here; try sending again tomorrow.
   - ja: 今日はご意見がいっぱいです！ここに保存したので、明日また送ってみてください。
   - es: ¡Hoy llegaron muchos mensajes! Quedó guardado aquí; intenta enviarlo mañana.
   - zh: 今天收到的反馈太多了！已保存在这里，请明天再试。
   - ko: 오늘은 의견이 아주 많아요! 여기에 저장했으니 내일 다시 보내 보세요.
145. Couldn't send it right now. It's saved here.
   - ja: 今は送れませんでした。ここに保存してあります。
   - es: No se pudo enviar ahora. Quedó guardado aquí.
   - zh: 现在无法发送，已保存在这里。
   - ko: 지금은 보낼 수 없어요. 여기에 저장했어요.
146. Feedback so far ({n})
   - ja: これまでのご意見（{n}）
   - es: Comentarios hasta ahora ({n})
   - zh: 已有反馈（{n}）
   - ko: 지금까지 보낸 의견 ({n})
147. Badge unlocked!
   - ja: バッジ獲得！
   - es: ¡Insignia desbloqueada!
   - zh: 获得徽章！
   - ko: 배지 획득!
148. Pick your player
   - ja: プレイヤーを選ぶ
   - es: Elige tu personaje
   - zh: 选择角色
   - ko: 캐릭터 고르기
149. Usual
   - ja: いつもの
   - es: El de siempre
   - zh: 默认
   - ko: 기본
150. Pick your pet
   - ja: ペットを選ぶ
   - es: Elige tu mascota
   - zh: 选择宠物
   - ko: 반려동물 고르기
151. Inventory
   - ja: 持ち物
   - es: Inventario
   - zh: 背包
   - ko: 소지품
152. Badges
   - ja: バッジ
   - es: Insignias
   - zh: 徽章
   - ko: 배지
153. See them
   - ja: 見る
   - es: Verlas
   - zh: 查看
   - ko: 보기
154. Blaze rods, ender pearls and eyes of ender stay with you from level to level. Put eyes in portal frames to open the boss portal.
   - ja: ブレイズロッド、エンダーパール、エンダーアイは次のステージにも持っていけます。ポータルの枠にアイをはめると、ボスのポータルが開きます。
   - es: Las varas de blaze, las perlas de ender y los ojos de ender van contigo de un nivel a otro. Pon ojos en los marcos del portal para abrir el portal del jefe.
   - zh: 烈焰棒、末影珍珠和末影之眼会一直带到下一关。把末影之眼放进传送门框架，就能打开Boss传送门。
   - ko: 블레이즈 막대, 엔더 진주, 엔더의 눈은 다음 레벨에도 가져가요. 포털 틀에 눈을 끼우면 보스 포털이 열려요.
155. Language
   - ja: 言語
   - es: Idioma
   - zh: 语言
   - ko: 언어
156. No pets yet. Buy one in the 🛒 Shop for {n} coins!
   - ja: ペットはまだいません。🛒 ショップで{n}コインで買えます！
   - es: Aún no tienes mascotas. ¡Compra una en la 🛒 Tienda por {n} monedas!
   - zh: 还没有宠物。去🛒 商店花{n}金币买一只吧！
   - ko: 아직 반려동물이 없어요. 🛒 상점에서 {n}코인에 살 수 있어요!
157. Find me in Pick Right
   - ja: Pick Rightで見つけてね
   - es: Encuéntrame en Pick Right
   - zh: 在 Pick Right 里找到我
   - ko: Pick Right에서 나를 찾아보세요
158. Blaze rod
   - ja: ブレイズロッド
   - es: Vara de blaze
   - zh: 烈焰棒
   - ko: 블레이즈 막대
159. Ender pearl
   - ja: エンダーパール
   - es: Perla de ender
   - zh: 末影珍珠
   - ko: 엔더 진주
160. Eye of ender
   - ja: エンダーアイ
   - es: Ojo de ender
   - zh: 末影之眼
   - ko: 엔더의 눈
161. Crafting table
   - ja: 作業台
   - es: Mesa de trabajo
   - zh: 工作台
   - ko: 제작대
162. Coins
   - ja: コイン
   - es: Monedas
   - zh: 金币
   - ko: 코인
163. Megacoins
   - ja: メガコイン
   - es: Megamonedas
   - zh: 超级金币
   - ko: 메가코인
164. Sound is off. Click to turn it on
   - ja: 音はオフです。クリックでオン
   - es: El sonido está apagado. Haz clic para encenderlo
   - zh: 声音已关闭。点击开启
   - ko: 소리가 꺼져 있어요. 클릭하면 켜져요
165. Sound is on. Click to turn it off
   - ja: 音はオンです。クリックでオフ
   - es: El sonido está encendido. Haz clic para apagarlo
   - zh: 声音已开启。点击关闭
   - ko: 소리가 켜져 있어요. 클릭하면 꺼져요
166. Menu
   - ja: メニュー
   - es: Menú
   - zh: 菜单
   - ko: 메뉴
167. There's a box to open!
   - ja: 開けられる箱があるよ！
   - es: ¡Hay una caja por abrir!
   - zh: 有盒子可以打开！
   - ko: 열 수 있는 상자가 있어요!
168. No levels here with that name.
   - ja: その名前のステージはありません。
   - es: Aquí no hay niveles con ese nombre.
   - zh: 这里没有叫这个名字的关卡。
   - ko: 그 이름의 레벨이 여기에는 없어요.
169. Look in Shared Levels
   - ja: みんなのステージで探す
   - es: Buscar en Niveles de todos
   - zh: 去大家的关卡里找
   - ko: 모두의 레벨에서 찾기
170. Your money
   - ja: 所持金
   - es: Tu dinero
   - zh: 你的钱
   - ko: 내 돈
171. {n} coins
   - ja: {n}コイン
   - es: {n} monedas
   - zh: {n}金币
   - ko: {n}코인
172. {n} megacoins
   - ja: {n}メガコイン
   - es: {n} megamonedas
   - zh: {n}超级金币
   - ko: {n}메가코인
173. Diamonds pay {n} coins, gold {n}, emeralds {n}. Megatite pays {n} megacoins. You keep what you picked up when you finish an official level or the Daily, and in Endless when your run ends. Levels players make don't pay.
   - ja: ダイヤは{1}コイン、金は{2}、エメラルドは{3}。メガタイトは{4}メガコイン。公式ステージかデイリーをクリアしたとき、エンドレスでは終わったときにもらえます。みんなのステージではもらえません。
   - es: Los diamantes valen {1} monedas, el oro {2} y las esmeraldas {3}. La megatita vale {4} megamonedas. Te quedas con lo que recogiste al terminar un nivel oficial o el diario, y en Sin fin cuando acaba tu partida. Los niveles hechos por jugadores no dan dinero.
   - zh: 钻石值{1}金币，黄金{2}，绿宝石{3}。超级石值{4}超级金币。完成官方关卡或每日关卡后，或无尽模式结束时，收集到的东西归你。玩家制作的关卡不给钱。
   - ko: 다이아몬드는 {1}코인, 금은 {2}, 에메랄드는 {3}이에요. 메가타이트는 {4}메가코인이에요. 공식 레벨이나 매일 레벨을 끝냈을 때, 무한 모드에서는 게임이 끝났을 때 받아요. 다른 사람이 만든 레벨에서는 받을 수 없어요.
174. Convert:
   - ja: 両替：
   - es: Cambiar:
   - zh: 兑换：
   - ko: 바꾸기:
175. {n} megacoin → {n} coins
   - ja: メガコイン{1}枚 → コイン{2}枚
   - es: {1} megamoneda → {2} monedas
   - zh: {1}超级金币 → {2}金币
   - ko: 메가코인 {1}개 → 코인 {2}개
176. {n} coins → {n} megacoin
   - ja: コイン{1}枚 → メガコイン{2}枚
   - es: {1} monedas → {2} megamoneda
   - zh: {1}金币 → {2}超级金币
   - ko: 코인 {1}개 → 메가코인 {2}개
177. All megacoins → coins
   - ja: メガコイン全部 → コイン
   - es: Todas las megamonedas → monedas
   - zh: 全部超级金币 → 金币
   - ko: 메가코인 전부 → 코인
178. All coins → megacoins
   - ja: コイン全部 → メガコイン
   - es: Todas las monedas → megamonedas
   - zh: 全部金币 → 超级金币
   - ko: 코인 전부 → 메가코인
179. Coin shop
   - ja: コインショップ
   - es: Tienda de monedas
   - zh: 金币商店
   - ko: 코인 상점
180. Buy
   - ja: 買う
   - es: Comprar
   - zh: 购买
   - ko: 사기
181. Stone sword
   - ja: 石の剣
   - es: Espada de piedra
   - zh: 石剑
   - ko: 돌 검
182. Iron sword
   - ja: 鉄の剣
   - es: Espada de hierro
   - zh: 铁剑
   - ko: 철 검
183. Diamond sword
   - ja: ダイヤの剣
   - es: Espada de diamante
   - zh: 钻石剑
   - ko: 다이아몬드 검
184. Shield
   - ja: シールド
   - es: Escudo
   - zh: 盾牌
   - ko: 방패
185. With no sword the boss takes {n} stomps. You always use the best sword you own.
   - ja: 剣がないとボスを倒すのに{n}回ふみつけが必要です。いつも一番強い剣を使います。
   - es: Sin espada, el jefe aguanta {n} pisotones. Siempre usas la mejor espada que tengas.
   - zh: 没有剑时，要踩Boss {n}次才能打败它。你总会使用自己最好的剑。
   - ko: 검이 없으면 보스를 {n}번 밟아야 해요. 항상 가진 것 중 가장 좋은 검을 써요.
186. Beat the boss in {n} stomps
   - ja: {n}回のふみつけでボスを倒せる
   - es: Vence al jefe con {n} pisotones
   - zh: 踩{n}次就能打败Boss
   - ko: {n}번 밟으면 보스를 이겨요
187. Saves you once from a mob hit (blazes, fireballs, end mobs, the boss). Then it's used up
   - ja: モブの攻撃を1回だけ防ぐ（ブレイズ、火の玉、エンドのモブ、ボス）。使うとなくなります
   - es: Te salva una vez del golpe de un mob (blazes, bolas de fuego, mobs del End, el jefe). Después se gasta
   - zh: 帮你挡住怪物的一次攻击（烈焰人、火球、末地怪物、Boss），之后就用完了
   - ko: 몹의 공격을 한 번 막아 줘요 (블레이즈, 화염구, 엔드 몹, 보스). 쓰고 나면 없어져요
188. Pet shop
   - ja: ペットショップ
   - es: Tienda de mascotas
   - zh: 宠物商店
   - ko: 반려동물 상점
189. A pet follows you through every level and makes its sound when you grab a diamond. Pick it on the title screen.
   - ja: ペットはどのステージにもついてきて、ダイヤを取ると鳴きます。タイトル画面で選べます。
   - es: Una mascota te sigue por todos los niveles y hace su sonido cuando recoges un diamante. Elígela en la pantalla de inicio.
   - zh: 宠物会跟着你走过每一关，你拿到钻石时它会叫。在标题画面选择宠物。
   - ko: 반려동물은 모든 레벨에서 따라다니고, 다이아몬드를 얻으면 소리를 내요. 타이틀 화면에서 고르세요.
190. Follows you around
   - ja: あなたについてくる
   - es: Te sigue a todas partes
   - zh: 会一直跟着你
   - ko: 나를 따라다녀요
191. Cat
   - ja: ネコ
   - es: Gato
   - zh: 猫
   - ko: 고양이
192. Dog
   - ja: イヌ
   - es: Perro
   - zh: 狗
   - ko: 개
193. Frog
   - ja: カエル
   - es: Rana
   - zh: 青蛙
   - ko: 개구리
194. Parrot
   - ja: オウム
   - es: Loro
   - zh: 鹦鹉
   - ko: 앵무새
195. Baby dragon
   - ja: ベビードラゴン
   - es: Dragón bebé
   - zh: 小龙
   - ko: 아기 드래곤
196. Kitten
   - ja: 子ネコ
   - es: Gatito
   - zh: 小猫
   - ko: 새끼 고양이
197. Horse
   - ja: ウマ
   - es: Caballo
   - zh: 马
   - ko: 말

## canvas: words drawn in the game picture

198. SPACE
   - ja: スペース
   - es: ESPACIO
   - zh: 空格
   - ko: 스페이스
199. HOLD SPACE
   - ja: スペース長押し
   - es: MANTÉN ESPACIO
   - zh: 按住空格
   - ko: 스페이스 길게
200. TO JUMP
   - ja: でジャンプ
   - es: PARA SALTAR
   - zh: 跳跃
   - ko: 눌러서 점프
201. TO TELEPORT
   - ja: でテレポート
   - es: PARA TELETRANSPORTARTE
   - zh: 传送
   - ko: 눌러서 순간이동
202. TO JUMP OR TELEPORT
   - ja: でジャンプ・テレポート
   - es: PARA SALTAR O TELETRANSPORTARTE
   - zh: 跳跃或传送
   - ko: 눌러서 점프나 순간이동
203. TO SPEED UP ELEVATORS
   - ja: でエレベーター加速
   - es: PARA ACELERAR ASCENSORES
   - zh: 加快电梯
   - ko: 누르면 엘리베이터가 빨라져요
204. TAP TO JUMP
   - ja: タップでジャンプ
   - es: TOCA PARA SALTAR
   - zh: 点击跳跃
   - ko: 눌러서 점프
205. TAP TO TELEPORT
   - ja: タップでテレポート
   - es: TOCA PARA TELETRANSPORTARTE
   - zh: 点击传送
   - ko: 눌러서 순간이동
206. TAP TO JUMP OR TELEPORT
   - ja: タップでジャンプ・テレポート
   - es: TOCA PARA SALTAR O TELETRANSPORTARTE
   - zh: 点击跳跃或传送
   - ko: 눌러서 점프나 순간이동
207. HOLD TO SPEED UP ELEVATORS
   - ja: 長押しでエレベーター加速
   - es: MANTÉN PULSADO PARA ACELERAR ASCENSORES
   - zh: 按住加快电梯
   - ko: 길게 누르면 엘리베이터가 빨라져요
208. FREE MOVE ▶
   - ja: 自由移動 ▶
   - es: MOVIMIENTO LIBRE ▶
   - zh: 自由移动 ▶
   - ko: 자유 이동 ▶
209. STOP {n}
   - ja: ストップ {n}
   - es: ALTO {n}
   - zh: 停 {n}
   - ko: 정지 {n}
210. BOOM!
   - ja: ドカーン！
   - es: ¡BUM!
   - zh: 轰！
   - ko: 쾅!
211. MEGA BOOM!
   - ja: 超ドカーン！
   - es: ¡MEGABUM!
   - zh: 超级大爆炸！
   - ko: 초대형 쾅!
212. BURNED!
   - ja: 燃えちゃった！
   - es: ¡QUEMADO!
   - zh: 烧焦了！
   - ko: 불탔어요!
213. DELETED!
   - ja: 消された！
   - es: ¡BORRADO!
   - zh: 被删除了！
   - ko: 삭제됐어요!
214. POOF!
   - ja: ポンッ！
   - es: ¡PUF!
   - zh: 噗！
   - ko: 펑!
215. THE FAN GOT YOU!
   - ja: ファンに巻きこまれた！
   - es: ¡TE ATRAPÓ EL VENTILADOR!
   - zh: 被风扇抓住了！
   - ko: 선풍기에 걸렸어요!
216. Jump
   - ja: ジャンプ
   - es: Saltar
   - zh: 跳跃
   - ko: 점프
217. Pause
   - ja: ポーズ
   - es: Pausa
   - zh: 暂停
   - ko: 일시정지
218. Walk
   - ja: 歩く
   - es: Caminar
   - zh: 行走
   - ko: 걷기
219. TAP
   - ja: タップ
   - es: TOCA
   - zh: 点击
   - ko: 누르기
220. PAUSE
   - ja: ポーズ
   - es: PAUSA
   - zh: 暂停
   - ko: 정지
221. Level Maker
   - ja: ステージメーカー
   - es: Creador de niveles
   - zh: 关卡编辑器
   - ko: 레벨 만들기
222. Shop
   - ja: ショップ
   - es: Tienda
   - zh: 商店
   - ko: 상점
223. Bought!
   - ja: 買った！
   - es: ¡Comprada!
   - zh: 买到了！
   - ko: 샀어요!
224. Stone sword
   - ja: 石の剣
   - es: Espada de piedra
   - zh: 石剑
   - ko: 돌 검
225. Iron sword
   - ja: 鉄の剣
   - es: Espada de hierro
   - zh: 铁剑
   - ko: 철 검
226. Diamond sword
   - ja: ダイヤの剣
   - es: Espada de diamante
   - zh: 钻石剑
   - ko: 다이아몬드 검
