import $ from 'jquery'
import * as bootstrap from 'bootstrap'

export default class Menu {
  constructor(game) {
    this.game = game

    this.memorySave = null
    this.optionsChanged = false
    this.firstInteraction = false
    this.menuMusic = null
    this.menuMusicOffset = 0
    this.autoHideMessageTimer = null

    this.devTools = true
    this.renderInfo = true

    this.saveSlotCount = 3

    this.currentPanel = 'main'
    this.mainMenuPosition = 0
    this.panelPosition = 0
    this.selectedSlotPosition = { load: null, save: null }

    this.saveEditActive = false
    this.saveEditOriginalName = ''

    this.menuSelectedColor = null
    this.menuDefaultColor = null

    this.options = {
      hints: false,
      autoHideMessages: 0,
      darkContrast: 0.004
    }

    this.buildHtml()
    this.init()
  }

  buildHtml() {
    const saveSlots = Array.from({ length: this.saveSlotCount }, (_, index) => {
      const slotName = `save${index + 1}`
      return `<input type="text" class="menu-save-slot menu-nav-item w-100 mb-2" data-slot="${slotName}" value="EMPTY" readonly>`
    }).join('')

    const loadSlots = Array.from({ length: this.saveSlotCount }, (_, index) => {
      const slotName = `save${index + 1}`
      return `<div class="menu-load-slot menu-nav-item w-100 mb-2" data-slot="${slotName}">EMPTY</div>`
    }).join('')

    this.game.devTools = this.devTools
      ? `
        <div class="my-3">--- Develop Tools ---</div>
        <div class="menu-option-row menu-nav-item my-3" data-option="lights">
          <input type="checkbox" id="lights-button" ${this.game.lightsOn ? 'checked' : ''}>
          <span>All Lights On</span>
        </div>
        <div class="menu-option-row menu-nav-item my-3" data-option="gravity">
          <input type="checkbox" id="gravity-button" ${this.game.gravity ? 'checked' : ''}>
          <span>Gravity</span>
        </div>
        <div class="menu-option-row menu-nav-item my-3" data-option="ghost">
          <input type="checkbox" id="ghost-button" ${this.game.ghostMode ? 'checked' : ''}>
          <span>Ghost Mode</span>
        </div>
        <div class="menu-option-row menu-nav-item my-3" data-option="render">
          <input type="checkbox" id="render-button" ${this.renderInfo ? 'checked' : ''}>
          <span>Render Info</span>
        </div>`
      : '';

    this.game.$menu = $(`
      <div id="menu-container">
        <div class="menu-container-bg"></div>
        <div class="full-size d-flex justify-content-center align-items-center">
          <div class="delta-time-menu text-white"></div>
          <div id="first-interaction-container">
            <button id="first-interaction-button" class="btn btn-success text-white rounded-0">Start Game</button>
            <div id="spider"></div>
          </div>
          <div class="modal" id="topLayer" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered">
              <div id="menu-bg" class="modal-content">
                <div id="bugs"></div>
                <div class="frame-corner-1"></div>
                <div class="frame-corner-2"></div>
                <div class="frame-corner-3"></div>
                <div class="frame-corner-4"></div>
                <div class="menu-frame">
                  <div class="frame-side frame-top">
                    <div class="frame-half frame-half-1"></div>
                    <div class="frame-half frame-half-2"></div>
                    <div class="frame-center"></div>
                  </div>
                  <div class="frame-side frame-right">
                    <div class="frame-half frame-half-1"></div>
                    <div class="frame-half frame-half-2"></div>
                    <div class="frame-center"></div>
                  </div>
                  <div class="frame-side frame-bottom">
                    <div class="frame-half frame-half-1"></div>
                    <div class="frame-half frame-half-2"></div>
                    <div class="frame-center"></div>
                  </div>
                  <div class="frame-side frame-left">
                    <div class="frame-half frame-half-1"></div>
                    <div class="frame-half frame-half-2"></div>
                    <div class="frame-center"></div>
                  </div>
                </div>
                <div class="modal-header border-0 p-0 m-0">
                  <div id="menu-logo" class="mt-0 pt-0"></div>
                </div>
                <div class="modal-body p-0 m-0">
                  <div id="menu-main" class="menu-panel text-center">
                    <button id="main-start-button" class="d-block menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto">New Game</button>
                    <button id="main-options-button" class="d-block menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto">Options</button>
                    <button id="main-fullscreen-button" class="d-block menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto">Full Screen</button>
                    <button id="main-information-button" class="d-block menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto">Information</button>
                    <button id="main-load-button" class="d-block menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto">Load Game</button>
                    <button id="main-save-button" class="menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto" style="display:none;">Save Game</button>
                    <button id="main-end-button" class="menu-button-bg menu-text-font menu-nav-item mb-2 p-0 rounded-0 mx-auto" style="display:none;">End Game</button>
                    <a href="https://tuccmann.donably.com/" target="_blank">
                      <div id="donably-button" class="">
                        <div class="d-inline-block icon-donably"></div>
                      </div>
                    </a>
                  </div>
                  <div id="menu-load" class="menu-panel menu-text-font-2" style="display:none;">
                    <div class="menu-text-title text-center w-100 mb-3">Load Game</div>
                    <div id="menu-load-slot-list" class="d-flex flex-column justify-content-start align-items-center mb-3">${loadSlots}</div>
                    <button id="local-loadgame-button" class="btn menu-load-button menu-text-font menu-nav-item text-uppercase w-100 mb-2">Load</button>
                    <button class="menu-back-button menu-text-font menu-nav-item btn btn-dark mt-3">Back</button>
                  </div>
                  <div id="menu-save" class="menu-panel menu-text-font-2" style="display:none;">
                    <div class="menu-text-title text-center w-100 mb-3">Save Game</div>
                    <div id="local-savegame-save-list" class="d-flex flex-column justify-content-start align-items-center mb-3">${saveSlots}</div>
                    <button id="local-savegame-button" class="btn menu-save-button menu-text-font menu-nav-item text-uppercase w-100 mb-2">Save</button>
                    <button class="menu-back-button menu-text-font menu-nav-item btn btn-dark mt-3">Back</button>
                  </div>
                  <div id="menu-options" class="menu-panel menu-text-font-2" style="display:none;">
                    <div class="menu-text-title text-center w-100">Options</div>
                    <div class="papper-bg p-0 py-1 my-4 text-center">
                      <div class="papper-bg-top"></div>
                      <div class="papper-bg-bottom"></div>
                      <div class="papper-text">
                        <div class="menu-option-row menu-nav-item my-3" data-option="hints">
                          <input type="checkbox" id="hints-button">
                          <span>Hints</span>
                        </div>
                        <div class="menu-option-row menu-nav-item my-3" data-option="autohide">
                          <div class="mb-2">Auto-hide messages</div>
                          <label class="me-2"><input type="radio" name="auto-hide-messages" value="0" checked>Off</label>
                          <label class="me-2"><input type="radio" name="auto-hide-messages" value="3">3s</label>
                          <label class="me-2"><input type="radio" name="auto-hide-messages" value="5">5s</label>
                          <label><input type="radio" name="auto-hide-messages" value="10">10s</label>
                        </div>
                        <div class="menu-option-row menu-nav-item my-3" data-option="darkcontrast">
                          <input type="checkbox" id="darkcontrast-button" checked>
                          <span>Maximum dark contrast</span>
                        </div>
                        <div id="distance-mode-container" class="menu-option-row menu-nav-item my-3" data-option="distance">
                          <div class="mb-2">Distance Mode</div>
                          <label class="me-2"><input type="radio" name="distance-mode" value="best">Best</label>
                          <label class="me-2"><input type="radio" name="distance-mode" value="medium">Medium</label>
                          <label><input type="radio" name="distance-mode" value="low" checked>Low</label>
                        </div>
                        <div class="menu-option-row menu-nav-item my-3" data-option="music">
                          <input type="checkbox" id="music-button"                                 >


                          <span>Music On</span>
                        </div>
                        <div class="menu-option-row menu-nav-item my-3" data-option="menumusic">
                          <input type="checkbox" id="menu-music-button"                            >


                          <span>Menu Music On</span>
                        </div>
                        ${this.game.devTools}
                      </div>
                    </div>
                    <button class="menu-back-button menu-text-font menu-nav-item btn text-uppercase mt-2">Back</button>
                  </div>
                  <div id="menu-information" class="menu-panel menu-text-font-2 p-1" style="display:none;">
                    <div class="nav nav-tabs border-0 d-flex flex-nowrap gap-2 w-100" role="tablist">
                        <button class="nav-link menu-top-button menu-text-font menu-nav-item p-0 m-0 rounded flex-fill active" style="flex-basis: 0; min-width: 0;" data-bs-toggle="tab" data-bs-target="#tab1" type="button" role="tab" aria-selected="true">Game Info</button>
                        <button class="nav-link menu-top-button menu-text-font menu-nav-item p-0 m-0 rounded flex-fill" style="flex-basis: 0; min-width: 0;" data-bs-toggle="tab" data-bs-target="#tab2" type="button" role="tab" aria-selected="false">My inspiration</button>
                        <button class="nav-link menu-top-button menu-text-font menu-nav-item p-0 m-0 rounded flex-fill" style="flex-basis: 0; min-width: 0;" data-bs-toggle="tab" data-bs-target="#tab3" type="button" role="tab" aria-selected="false">The Development</button>
                        <button class="menu-back-button menu-text-font menu-nav-item btn btn-dark">Back</button>
                    </div>
                    <div class="tab-content p-0 m-0 py-1">
                      <div class="tab-pane fade show active" id="tab1" role="tabpanel">
                        <div class="papper-bg p-5 pt-3 pb-0 m-0 my-4">
                          <div class="papper-bg-top"></div>
                          <div class="papper-bg-bottom"></div>
                            <div class="papper-text">
                              <div class="row g-2 align-items-start">
                                <div class="col-6 pe-3">
                                  <div class="keyboard-img"></div>
                                  <div class="mt-3 d-flex flex-column gap-1 small keyboard-info-text fs-4">
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box purple flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Head movement controls:</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-12 key-text"><strong class="menu-text-red1 fs-6">Page Up or Scroll Up</strong> : Look Up</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1 fs-6">Page Down or Scroll Down</strong> : Look Down</div>
                                    </div>
                                  </div>
                                  <div class="d-flex flex-column gap-1 small keyboard-info-text fs-4">
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box orange flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Open Menu or Exit Inventory</span>
                                    </div>
                                  </div>
                                  <div class="mt-3 d-flex flex-column gap-1 small keyboard-info-text fs-4">
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box blue flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Open or Close Inventory</span>
                                    </div>
                                    <div class="d-flex align-items-center gap-2 ms-4">
                                      <span class="key-text fw-bold menu-text-green2 mt-1 fs-6">Enter - in Inventory: Activate Selection</span>
                                    </div>
                                  </div>
                                  <div class="mt-2 d-flex align-items-center justify-content-center gap-2 text-center">
                                    <div class="text-uppercase hand-font fs-4">Game Creator:</div>
                                    <a href="mailto:tuccmann@gmail.com" class="p-0 m-0">
                                      <div class="tuccmann-logo"></div>
                                    </a>
                                  </div>
                                  <div class="p-0 m-0 text-center hand-font fs-5" style="position: relative !important; top: -10px !important;">
                                    <span class="title-width text-uppercase">Game Code:</span>
                                    <a class="link-colors text-uppercase" href="https://github.com/MikiDani/ancientlaw" target="_blank">github.com</a>
                                  </div>
                                </div>
                                <div class="col-6 keyboard-info-text fs-4">
                                  <div class="d-flex flex-column gap-1 small">
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box green flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Movement keys:</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-5 key-text"><strong class="menu-text-red1">W</strong> : Forward</div>
                                      <div class="col-7 key-text"><strong class="menu-text-red1">A</strong> : Left</div>
                                      <div class="col-5 key-text"><strong class="menu-text-red1">S</strong> : Backward</div>
                                      <div class="col-7 key-text"><strong class="menu-text-red1">D</strong> : Right</div>
                                    </div>
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box lightgreen flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Movement Actions Keys:</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-5 key-text"><strong class="menu-text-red1">C</strong> : Crouch</div>
                                      <div class="col-7 key-text"><strong class="menu-text-red1">SPACE</strong> : Jump</div>
                                    </div>
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box gold flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Shift key modes</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-12 key-text"><strong class="menu-text-red1">SHIFT</strong> : Attack with knife</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1">SHIFT</strong> : Run - when not holding a knife</div>
                                    </div>
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box red flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Mode keys</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-5 key-text"><strong class="menu-text-red1">Q</strong> : LOOK mode</div>
                                      <div class="col-7 key-text"><strong class="menu-text-red1">E</strong> : USE mode</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1">F</strong> : Toggle CLICK or FREE LOOK mode</div>
                                    </div>
                                    <div class="d-flex align-items-center gap-2">
                                      <span class="color-box lightred flex-shrink-0"></span>
                                      <span class="key-text fw-bold menu-text-green1">Use Object key</span>
                                    </div>
                                    <div class="row g-1 ps-4 mt-1 mb-3 key-text">
                                      <div class="col-12 key-text"><strong class="menu-text-red1">0</strong> : Empty hands</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1">1</strong> : Lamp (limited vertical head movement)</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1">2</strong> : Knife</div>
                                      <div class="col-12 key-text"><strong class="menu-text-red1">3</strong> : Cigarette</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div class="tab-pane fade" id="tab2" role="tabpanel">
                        <div class="papper-bg p-1 ps-5 pe-3 my-4">
                          <div class="papper-bg-top"></div>
                          <div class="papper-bg-bottom"></div>
                          <div class="papper-text nimbus-font nimbus-font pe-3 my-5">
                            <div class="menu-text-green1 fw-bold mx-5 mt-3">Ez a játék egy "First-Person Point-and-Click Survival Horror". Kérdezhetik, hogy az micsoda? Az én egyszerű definícióm a következő: olyan játék, amelyben a karakter szemszögéből látod a világot, és kattintásokkal tudsz információt gyűjteni, valamint interakcióba lépni a környezeteddel (LOOK/USE mode). Közben helyszíneket fedezel fel, tárgyakat gyűjtesz, egyszerű puzzle-öket oldasz meg, és próbálsz előrehaladni a történetben. A játék során talált naplóbejegyzések segítenek megérteni a történetet, és hasznos támpontokat adnak a továbbjutáshoz.</div>
                            <div class="menu-text-title2 mt-4 mb-2">My inspiration</div>
                            Tuccmann vagyok, webfejlesztő. Ez magyarázza, hogy böngészőre dolgozok. Ezt a játékot főleg retró arcoknak ajánlom, akik velem együtt voltak kölykök a kilencvenes évek elején, persze meg mindenki másnak is, aki elmerül a nyúl üregében...<br>
                            Már fiatal koromban, az éppen aktuális kedvenc játékaimmal játszva tudat alatt megfogalmazódott bennem az igény, hogy reprodukáljam a játékok azon technikai megoldásait, amelyek akkoriban mérföldkőnek számítottak. Ez olyan formában jelentkezett, hogy megjelent a fejemben a "hogyan tudták ezt megcsinálni?" faktor. Ezt a kíváncsiságot sosem tudtam elengedni. A mostani játékom is ennek a gyerekkorom óta bennem élő kíváncsiságnak a kiteljesedése.<br><br>
                            Az én gyerekkoromban az akció- és platformjátékok mellett a szöveges kalandjátékok is nagyon népszerűek voltak (sok más játékstílus mellett). A platformjátékok valamiért sose voltak a lelkemnek valók, a szöveges kalandjátékokat meg unalmasnak találtam. Ami viszont igazán megfogott, és amit nagyon megszerettem, az egy furcsa kombináció volt: a Lucasfilm Gamesnél megjelenő, SCUMM-motorra épülő point-and-click kalandjátékok. Mászkálós és szöveges játék egyszerre. Maniac Mansion, Zak McKracken, Monkey Island. Fantasztikus humoruk és egyedi, klikkelős játékmódjuk magával ragadott. Ezzel a játékmóddal még C64-en találkoztam.<br><br>
                            Majd jött a PC-s korszak. Amikor eljutott hozzám a Wolf3D, annyira lenyűgözött a háromdimenziós, "realisztikus", perspektivikusan megjelenített világ, hogy az alapjaiban határozta meg a játékokhoz való hozzáállásomat ezt követően.<br><br>
                            Korábban már láttam egy poligonokból felépített, textúrák nélküli, háromdimenziós tankos játékot (Battlezone 1984), de az számomra túlságosan rideg volt, és a tankok sem hoztak lázba. Illetve ne hagyjuk ki a (Dark Side 1988) játékot, ahol már egy picit megéreztem, hogy mi lehet jó egy 3D-s játékban, de az még katyvasz volt nekem. Ezekben a játékokban még nem tört felszínre bennem az, amit a Wolf3D előhozott. Az akkoriban elterjedt platform- és izometrikus játékok háttérbe szorultak nálam, és ha megjelent egy új FPS, az ütötte a többi játékot.<br><br>
                            Ugyanebben az évben (1992) adták ki az Alone in the Darkot, amely szintén a játékok csúcsát jelentette számomra. Ez volt az első olyan poligonos 3D-s játék, amely nem ridegen, hanem filmszerűen hatott rám, nem is beszélve arról a fantasztikus hangulatról, amelyet magából árasztott. Ráadásul volt egy Sound Galaxy (8 bit) hangkártya a gépemben, amely a hangoknak köszönhetően az élmény legalább 40 százalékát adta. Emlékszem, számtalanszor játszottam újra a játékot egészen addig a pontig, ahol végigjátszás híján mindig elakadtam. Az inventoryt legalább annyira imádtam, mint magát a játékot, különösen azt, ahogyan a tárgyak interaktívan mozogtak benne. Ezt le sem tagadhatnám, ha kipróbálod a játéknak az inventoryját.<br><br>
                            "First-Person Point-and-Click Adventure Game". Számomra máig felfoghatatlan, hogy ez a játékmód miért nem terjedt el a kilencvenes évek közepén. A technológia adott volt a Doom utáni években, csak a shooterjátékmódot kellett volna lecserélni az akkor még mindig nagyon népszerű point-and-click játékmódra. Izgalmas történetekkel összekapcsolt, látványos játékok születhettek volna, de valamiért ez a fúzió nem jött létre akkor, amikor minden egyszerre rendelkezésre állt hozzá. Ez máig rejtély marad számomra. A The Elder Scrolls-játékokat talán ide lehetne erőszakolni, de számomra valahogy nem illenek ebbe a kategóriába, mert másra voltak kihegyezve: First-Person RPG-k voltak. A fantasy AD&D-világtól nem tudtak elrugaszkodni. Akkoriban egyetlen olyan játékkal találkoztam, amely ezzel próbálkozott, a (Normality 1996). Belső nézetes point-and-click kalandjáték volt, kellemesen fanyar humorral, az akciójátékokra jellemző agresszió nélkül. Nagyon szerettem. Akkoriban biztos voltam benne, hogy lesznek még hasonló játékok, de tévedtem. Ezt a kihalt ágat, ezt a zsákutcát szeretném újra megnyitni a játékommal...
                            <div class="d-flex justify-content-center align-items-center nimbus-font mb-3">
                              <span class="nimbus-font fw-bold menu-text-green2 fs-5">Így jött létre a</span>
                              <div class="icon-cottage"></div>
                              <span class="nimbus-font fw-bold menu-text-green2 fs-5 mx-3 px-3"></span>
                            </div>
                            A játék alapjait, még konkrét történet nélkül, úgy képzeltem el, hogy tudtam, egy, a Quake alapjaira hajazó 3D-s motort szeretnék létrehozni, de nem egy shootert, hanem egy point-and-click kalandjátékelemekre épülő játékot.<br><br>
                            Az inspirációim ismeretében remélem, hogy élvezni fogod a játékot. Ha "retró" arc vagy, biztos értékelni fogod. Ne állj neki nagy elvárásokkal, de ha elnyeri a tetszésedet, hívj meg egy kávéra!
                            <div class="d-flex justify-content-center align-items-center">
                              <a href="https://tuccmann.donably.com/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">
                                <div class="d-inline-block icon-donably"></div>
                              </a>
                              <a href="https://tuccmann.donably.com/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">
                                <span>https://tuccmann.donably.com/</span>
                              </a>
                            </div>
                            A fejlesztés folytatódik, és a színfalak mögött már biztosan készül a következő projektem...
                            <br><br>
                            <div class="menu-text-title2 my-3">The games that inspired me:</div>
<div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-maniac-mansion"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Maniac_Mansion" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Maniac Mansion (1987)</a> - A point-and-click játékok atyja. Gyerekkorom meghatározó játéka, sok vidámsággal.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-alone-in-the-dark"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Alone_in_the_Dark_(1992_video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Alone in the Dark (1992)</a> - Korszakalkotó túlélőhorror. Szerintem itt találkozott először a művészet és a poligongrafika. Pár évente végigjátszom, olyan nyomot hagyott bennem.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-normality"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Normality_(video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Normality (1996)</a> - Ez az, amit hiányoltam a kétezres évekből. Belső nézetű 3D-kalandjáték klasszikus tárgyhasználattal és nagyon jó humorral.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-quake"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Quake_(video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Quake (1996)</a> - Korszakalkotó játék az ID-től. A sprite-ok elfelejtve, már teljes háromdimenziós objektumok.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="tab-pane fade" id="tab3" role="tabpanel">
                        <div class="papper-bg p-1 ps-5 pe-3 my-4">
                          <div class="papper-bg-top"></div>
                          <div class="papper-bg-bottom"></div>
                          <div class="papper-text nimbus-font pe-3 my-5">
                            <div class="menu-text-title2 mt-0 mb-2">A fejlesztés</div>
                            Mindig tudtam, hogy egyszer eljön az az idő, amikor lehetőségem lesz utánanézni a játékmotorok működésének, és megérteni azok alapjait, felépítését. A raycastermotorom (<a href="https://ancientlaw.tuccmann.com/" target="_blank" class="link-colors fw-bold text-uppercase">Ancient Law</a>) elkészítése után kerestem a következő lépcsőfokot, amelyet szerettem volna megugrani.<br><br>
                            Arra jutottam, hogy a Wolf3d raycastermotorjának elkészítése után kihagyom a Doom által képviselt technológiai lépcsőfokot. Azért döntöttem így, mert az akkori gépek teljesítménybeli korlátai miatt alkalmazott sprite-ok használatát, valamint a két tengelyre épülő pályaszerkesztési technológia alapjait ki akartam hagyni. Inkább az érdekelt, hogyan lehetne túllépni ezeken a megoldásokon, és megvalósítani egy teljes értékű háromdimenziós megjelenítést. Ezért végül ezt tűztem ki célul.<br><br>
                            A játék fejlesztését 2024 decemberében kezdtem el. A célom a tanulás volt, ezért a játék fejlesztése során nem használtam generatív AI-kódolást. Voltak olyan problémák, amelyek megoldásában segítségemre volt az AI-chat, de a kód javítását és integrálását én csináltam. A motor lassúsága és esetleges bugjai a fejlesztői munkám eredményei. Úgy voltam vele, hogy ez a projektem még a saját, emberi kódolásom eredményét tükrözze. Szerettem volna, ha marad még egy olyan kódom, amelyet később előszedve tudhatom, hogy ezt még egyedül izzadtam végig.<br><br>
                            A teljes 3D-s megjelenítést a játék editorjában meg is valósítottam. Ebben nagy segítségemre voltak <a href="https://www.youtube.com/@javidx9" target="_blank" class="link-colors fw-bold text-uppercase">David Barr (javidx9)</a> 3D-s megjelenítésről szóló videói. Innen is köszönet neki!
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-javidx9"></div>
                              <a href="https://www.youtube.com/watch?v=ih20l3pJoeU" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://www.youtube.com/watch?v=ih20l3pJoeU</a>
                            </div>
                            <div class="menu-text-title2 my-3">TuccMann Tech2 Engine</div>
                            A játékhoz saját editort készítettem. Pontosabban az editorhoz készítettem egy játékot. David videóiban elmagyarázott alapokat felhasználva megalkottam a saját megjelenítőmotoromat. Lassú, pixeles, és nem is tartalmaz fénykezelést, de a saját motorom! Élvezet volt megalkotni, közben pedig megérteni és tanulni a perspektivikus megjelenítés alapjait. Az alapok, valamint a vetítési mátrix működésének megértéséhez és alkalmazásához tökéletes volt. Nem beszélve a többi munkáról: felépíteni az editor szerkezetét, modellek adatainak tárolását. Ha letöltöd a GitHubról, használhatod is minden funkcióval, de itt is megnézheted a mentésfunkció működése nélkül:
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-tm-tech2"></div>
                              <a href="https://cottage.tuccmann.com/tmeditor.php/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">TuccMann Tech2 Editor</a>
                            </div>
                            Ha kipróbálod az editort, a 3D-s nézetablakban a saját motorom fut. A 3D-s megjelenítés mellett a háromdimenziós objektumok (tárgyak, ellenfelek) animációs logikáját is én találtam ki és valósítottam meg. Ehhez az első Alone in the Darkban alkalmazott, animációs fázisok közötti interpoláció működésének kellett utánanéznem. Az editorban ezt is kipróbálhatod, ha például betöltesz egy olyan ellenfelet, amelynek már elkészítettem az animációs fázisait.<br><br>
                            Ahhoz viszont, hogy egy átlagember számára is valamennyire élvezhető játékot készítsek, az editorban elmentett adatokat a játék "frontendes" motorjában már a <strong class="menu-text-green2 text-uppercase">threejs</strong> segítségével dolgozom fel és jelenítem meg.<br>
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-threejs"></div>
                              <a href="https://threejs.org/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://threejs.org/</a>
                            </div>
                            A Three.js sokkal többet tud annál, mint amennyit kihasználok belőle, de ragaszkodtam az editorban kialakított saját modellkezelési logikámhoz. Az én motorom kizárólag háromszögek textúrázott megjelenítésére épül. A háromszögek 3D-s megjelenítésén túl a Three.js fénykezelési lehetőségeit is kihasználtam (a játékom csak PointLight típusú fényforrásokat használ), valamint a térbeli hangok lejátszását is erre bíztam. Külön örültem annak, hogy a hangkezelést nem kellett külön megírnom, bár ellenkező esetben valószínűleg az (Ancient Law) játékom hangmodulját fejlesztettem volna tovább.
                            <div class="menu-text-title2 my-3">Sounds</div>
                            A játék összes hangja a sounds könyvtárban található. A játékban megszólaló hangokat a Pixabayről töltöttem le, majd a nyers hanganyagok szerkesztésével és utómunkázásával készítettem el a végleges hangokat.
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-pixabay"></div>
                              <a href="https://pixabay.com/sound-effects/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://pixabay.com/sound-effects/</a>
                            </div>
                            <div class="my-3">A játék zenéit egy barátom, <a href="https://dimitrepeat.bandcamp.com/" class="link-colors fw-bold text-uppercase nimbus-font fs-6" target="_blank">dimitrepeat</a>, készítette. A zenéinek részletei az ő engedélyével kerültek be a játékba.</div>
                            <div class="menu-text-title2 my-3">Grafika</div>
                            A játékban megjelenő textúrák alapjait halásztam az internetről, vagy ChatGPT-vel generáltam, attól függően, hogy éppen mire volt szükségem a pálya-, inventory-, menü- és modelltervezés során. A generálás után a képeket az általam ideálisnak tartott állapotig szerkesztettem. A képek hisztogramját egyenként beállítottam, majd a játékhoz optimalizálva méreteztem őket. A textúraképek esetében törekedtem a 64 és 512 pixel közötti méretek használatára.<br><br>
                            Az utómunkák miatt magaménak érzem a grafikákat. Bár nem én rajzoltam őket, a textúrák elkészítésében és a textúrázásban is sok munkám van. A menüben és az inventoryban megjelenő grafikákat szintén ilyen módon készítettem el. Ezek a data/ és az img/ könyvtárban találhatók, PNG-formátumban.
                            <div class="menu-text-title2 my-3">The Story</div>
                            A játék alaptörténetének és a puzzle-öknek a kitalálásában ChanJackie barátom volt segítségemre. Együtt kezdtük el kitalálni a világot még két éve, mikor mondtam neki, hogy egy 3D-s játék motorjának az alapjaira készülök. Ötleteltünk többször telefonon és személyesen is, hogy milyen világba helyezkedjen el a játék. Mikor ez már körvonalazódott, jött a puzzle-darabok ötletelése a levegőbe. Konkrét puzzle-elemeket akkor kezdtük el kidolgozni, mikor a ház és az udvar alapjait megszerkesztettem az editoromban 2025 karácsonya körül. A puzzle-ök nagy részét is közösen találtuk ki. Innen is köszönet neki!
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-chanjackie"></div>
                              <a href="https://www.youtube.com/@chanjackie2299" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://www.youtube.com/@chanjackie2299</a>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div id="local-savegame-message" class="text-center w-100 mt-2"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `)

    $('body').append(this.game.$menu)

    this.game.gravity = this.game.gravityValue

    this.readInventoryMenuColors()
    this.refreshSaveSlots()
    this.showPanel('main', false)
  }

  init() {
    this.bindEvents()
    this.menuKeyboardControls()
  }

  bindEvents() {
    $(document).on('click', '#first-interaction-button', () => {
      this.firstInteraction = true
      this.game.listener.context.resume()

      this.mainMenuPosition = 3
      this.refreshMenuSelection()

      this.game.sound.play(300, { volume: 0.5, loop: false })
      this.showModal()
      this.startMenuMusic()
    })

    $('.btn-close').on('click', function () {
      setTimeout(function () {
        if (document.activeElement) document.activeElement.blur()
      }, 10)
    })

    $('#render-button').on('change', event => {
      this.renderInfo = $(event.currentTarget).prop('checked')
    })

    $('#gravity-button').on('click', event => {
      const $this = $(event.currentTarget)
      this.game.gravity = $this.prop('checked') ? this.game.gravityValue : 0
    })

    $('#hints-button').on('click', event => {
      const $this = $(event.currentTarget)
      this.options.hints = $this.prop('checked')
    })

    $('#darkcontrast-button').on('click', event => {
      const $this = $(event.currentTarget)

      this.options.darkContrast = $this.prop('checked') ? 0.012 : 0.004
      this.optionsChanged = true
    })

    $('#lights-button').on('click', event => {
      this.game.lightsOn = $(event.currentTarget).prop('checked')
      this.optionsChanged = true
    })

    $('#ghost-button').on('click', event => {
      const $this = $(event.currentTarget)
      this.game.ghostMode = $this.prop('checked')
    })

    $('#music-button').on('change', () => {
      this.musicOptions()
    })

    $('#menu-music-button').on('change', event => {
      if ($(event.currentTarget).prop('checked')) this.startMenuMusic()
      else this.pauseMenuMusic()
    })

    $("input[name='distance-mode']").on('change', () => {
      this.optionsChanged = true
    })

    $("input[name='auto-hide-messages']").on('change', event => {
      this.options.autoHideMessages = Number($(event.currentTarget).val())
      this.clearAutoHideMessageTimer()
    })

    $('#menu-options input').on('change', () => {
      this.game.sound.play(301, { volume: 0.7, loop: false })
    })

    $('#local-savegame-button').on('click', async () => {
      if (this.saveEditActive) return

      const slotName = this.getSelectedSlotName('save')
      if (!slotName) return

      await this.saveGame(slotName, null, false)
    })

    $('#local-loadgame-button').on('click', async () => {
      this.selectedSlotPosition.load = this.panelPosition
      this.refreshMenuSelection()
      const slotName = this.getSelectedSlotName('load')
      if (!slotName || !this.hasSaveSlot(slotName)) return

      await this.loadGame(slotName)
    })

    $(document).on('click', '.menu-save-slot', event => {
      if (this.saveEditActive) return

      const $items = $('#menu-save .menu-save-slot')
      this.panelPosition = $items.index(event.currentTarget)
      this.selectedSlotPosition.save = this.panelPosition

      this.refreshMenuSelection()
    })

    $(document).on('input', '.menu-save-slot', event => {
      if (!this.saveEditActive) return

      const value = String($(event.currentTarget).val() ?? '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')

      $(event.currentTarget).val(value)
    })

    $(document).on('click', '.menu-load-slot', event => {
      const $items = $('#menu-load .menu-load-slot')
      this.panelPosition = $items.index(event.currentTarget)
      this.selectedSlotPosition.load = this.panelPosition
      this.refreshMenuSelection()
    })

    $(document).on('click', '#menu-main .menu-nav-item:visible', event => {
      const $items = this.getMainMenuItems()
      this.mainMenuPosition = $items.index(event.currentTarget)
      this.refreshMenuSelection()

      if (event.originalEvent) this.game.sound.play(300, { volume: 0.5, loop: false })
    })

    $(document).on('click', '#menu-options .menu-option-row', event => {
      const $items = this.getPanelItems('options')
      this.panelPosition = $items.index(event.currentTarget)
      this.refreshMenuSelection()
      if (!$(event.target).is('input, label')) {
        this.activateOption($(event.currentTarget).data('option'))
      }
    })

    $('#main-start-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)

      if (this.game.mapLoading) {
        await this.resumeGame()
      } else {
        this.newGame()
      }
    })

    $('#main-load-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)
      this.showPanel('load')
    })

    $('#main-save-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)
      this.showPanel('save')
    })

    $('#main-end-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)
      this.endGame()
    })

    $('#main-options-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)
      this.showPanel('options')
    })

    $('#main-fullscreen-button').on('click', async () => {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    })

    $(document).on('fullscreenchange', async () => {
      const fullscreen = !!document.fullscreenElement

      $('#main-fullscreen-button').html(fullscreen ? 'Exit Full Screen' : 'Full Screen')

      if (navigator.keyboard?.lock) {
        try {
          if (fullscreen) {
            await navigator.keyboard.lock(['Escape'])
          } else {
            navigator.keyboard.unlock()
          }
        } catch (error) {
          console.warn('Keyboard Lock error:', error)
        }
      }
    })

    $('#main-information-button').on('click', async event => {
      if (event.originalEvent) await this.mainMenuMouseClickEffect(event.currentTarget)
      this.showPanel('information')
    })

    $('#menu-information [data-bs-toggle="tab"]').on('click', event => {
      this.panelPosition = this.getPanelItems('information').index(event.currentTarget)
      this.refreshMenuSelection()
    })

    $('.menu-back-button').on('click', () => {
      if (this.saveEditActive) this.cancelSaveNameEdit()
      this.game.sound.play(300, { volume: 0.5, loop: false })
      this.showPanel('main', false)
    })
  }

  menuKeyboardControls() {
    document.addEventListener('keydown', event => {
      if (this.game.currentState != 'menu' || this.currentPanel != 'information') return;
      const left = event.key == 'ArrowLeft' || event.key == 'a' || event.key == 'A'
      const right = event.key == 'ArrowRight' || event.key == 'd' || event.key == 'D'

      if (!left && !right) return;

      event.preventDefault()
      event.stopImmediatePropagation()
      this.moveMenuSelection(left ? -1 : 1)
    }, true)

    $(document).on('keydown.menu', async event => {
      if (this.game.currentState != 'menu') return;

      if (event.key == 'Enter' && this.firstInteraction) {
        if (this.currentPanel != 'options') this.game.sound.play(300, { volume: 0.5, loop: false })
        event.stopImmediatePropagation()
      }

      if (this.saveEditActive) {
        if (event.key == 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          this.cancelSaveNameEdit()
          return;
        }

        if (event.key == 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          await this.confirmSaveNameEdit()
          return;
        }
        return;
      }

      if (event.key == 'Escape' || event.key == 'Backspace') {
        if (this.currentPanel != 'main') {
          event.preventDefault()
          event.stopPropagation()
          this.showPanel('main', false)
        }
        return;
      }

      if (this.currentPanel == 'information') {
        if (event.key == 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          await this.activateMenuSelection()
        }
        return;
      }

      if (this.currentPanel == 'options' && (event.key == 'ArrowLeft' || event.key == 'ArrowRight')) {
        event.preventDefault()
        event.stopPropagation()
        return
      }

      if (event.key == 'ArrowUp' || event.key == 'w' || event.key == 'W') {
        event.preventDefault()
        event.stopPropagation()
        this.moveMenuSelection(-1)
        return;
      }

      if (event.key == 'ArrowDown' || event.key == 's' || event.key == 'S') {
        event.preventDefault()
        event.stopPropagation()
        this.moveMenuSelection(1)
        return;
      }

      if (event.key == 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        await this.activateMenuSelection()
      }
    })
  }

  getMainMenuItems() {
    return $('#menu-main .menu-nav-item').filter(function () {
      return $(this).css('display') !== 'none'
    })
  }

  getPanelItems(panelName = this.currentPanel) {
    if (panelName == 'load') { return $('#menu-load .menu-nav-item:visible') }
    if (panelName == 'save') { return $('#menu-save .menu-nav-item:visible') }
    if (panelName == 'options') { return $('#menu-options .menu-nav-item:visible') }
    if (panelName == 'information') { return $('#menu-information .menu-nav-item:visible') }
    return $()
  }

  moveMenuSelection(direction) {
    const $items = this.currentPanel == 'main' ? this.getMainMenuItems() : this.getPanelItems()

    if (!$items.length) return;

    if (this.currentPanel == 'information') {
      this.panelPosition = (this.panelPosition + direction + $items.length) % $items.length

      const $selected = $items.eq(this.panelPosition)

      if ($selected.is('[data-bs-toggle="tab"]')) {
        bootstrap.Tab.getOrCreateInstance($selected[0]).show()
      }

      this.refreshMenuSelection()
      return;
    }

    if (this.currentPanel == 'main') {
      this.mainMenuPosition = Math.max(0, Math.min(this.mainMenuPosition + direction, $items.length - 1))
    } else {
      this.panelPosition = Math.max(0, Math.min(this.panelPosition + direction, $items.length - 1))

      if ((this.currentPanel == 'load' || this.currentPanel == 'save') && this.panelPosition < this.saveSlotCount) {
        this.selectedSlotPosition[this.currentPanel] = this.panelPosition
      }
    }

    this.refreshMenuSelection()
  }

  async activateMenuSelection() {
    if (this.currentPanel == 'main') {
      const $items = this.getMainMenuItems()
      const $selected = $items.eq(this.mainMenuPosition)

      if (!$selected.length) return
      $selected.trigger('click')
      return;
    }

    if (this.currentPanel == 'load') {
      const $selected = this.getPanelItems('load').eq(this.panelPosition)
      if (!$selected.length) return;

      if ($selected.hasClass('menu-back-button')) {
        this.showPanel('main', false)
        return;
      }

      if ($selected.is('#local-loadgame-button')) {
        $selected.trigger('click')
        return;
      }

      const slotName = this.getSelectedSlotName('load')
      if (!slotName || !this.hasSaveSlot(slotName)) return;

      await this.loadGame(slotName)
      return;
    }

    if (this.currentPanel == 'save') {
      const $selected = this.getPanelItems('save').eq(this.panelPosition)
      if (!$selected.length) return;

      if ($selected.hasClass('menu-back-button')) {
        this.showPanel('main', false)
        return;
      }

      if ($selected.is('#local-savegame-button')) {
        $selected.trigger('click')
        return;
      }

      this.selectedSlotPosition.save = this.panelPosition
      this.refreshMenuSelection()

      this.startSaveNameEdit()
      return;
    }

    if (this.currentPanel == 'options') {
      const $items = this.getPanelItems('options')
      const $selected = $items.eq(this.panelPosition)
      if (!$selected.length) return;

      if ($selected.hasClass('menu-back-button')) {
        this.game.sound.play(300, { volume: 0.5, loop: false })
        this.showPanel('main', false)
        return;
      }

      this.activateOption($selected.attr('data-option'))
      return;
    }

    if (this.currentPanel == 'information') {
      const $selected = this.getPanelItems('information').eq(this.panelPosition)

      if ($selected.hasClass('menu-back-button')) {
        this.showPanel('main', false)
      }
      return;
    }
  }

  activateOption(optionName) {
    if (optionName == 'menumusic') {
      $('#menu-music-button').prop('checked', !$('#menu-music-button').prop('checked')).trigger('change')
      return;
    }

    if (optionName == 'hints') {
      $('#hints-button').trigger('click')
      return;
    }

    if (optionName == 'darkcontrast') {
      $('#darkcontrast-button').trigger('click')
      return;
    }

    if (optionName == 'music') {
      $('#music-button') .prop( 'checked', !$('#music-button').prop('checked') ) .trigger('change')
      return;
    }

    if (optionName == 'lights') {
      $('#lights-button').trigger('click')
      return;
    }

    if (optionName == 'ghost') {
      $('#ghost-button').trigger('click')
      return;
    }

    if (optionName == 'gravity') {
      $('#gravity-button').trigger('click')
      return;
    }

    if (optionName == 'render') {
      $('#render-button').trigger('click')
      return;
    }

    if (optionName == 'autohide') {
      const values = [0, 3, 5, 10]
      const currentIndex = values.indexOf(this.options.autoHideMessages)
      const nextValue = values[(currentIndex + 1) % values.length]
      $(`input[name='auto-hide-messages'][value='${nextValue}']`).prop('checked', true).trigger('change')
      return;
    }

    if (optionName == 'distance') {
      const values = [ 'best', 'medium', 'low' ]
      const currentValue = $("input[name='distance-mode']:checked").val()
      const currentIndex = values.indexOf(currentValue)
      const nextValue = values[(currentIndex + 1) % values.length]
      $(`input[name='distance-mode'][value='${nextValue}']`).prop('checked', true).trigger('change')
    }
  }

  clearAutoHideMessageTimer() {
    if (this.autoHideMessageTimer == null) return;
    clearTimeout(this.autoHideMessageTimer)
    this.autoHideMessageTimer = null
  }

  showGameMessage(html) {
    this.clearAutoHideMessageTimer()
    $('#text-box-text').html(html)
    $('#text-box').removeClass('text-box-centered').show()
    const seconds = this.options.autoHideMessages
    if (!seconds || this.game.startGameInfoText || this.game.finishGameInfoText) return;
    this.autoHideMessageTimer = setTimeout(() => {
      this.autoHideMessageTimer = null
      if (this.game.startGameInfoText || this.game.finishGameInfoText) return;
      this.hideGameMessage()
    }, seconds * 1000)
  }

  hideGameMessage() {
    this.clearAutoHideMessageTimer()
    $('#text-box').removeClass('text-box-centered').hide()
    $('#text-box-text').html('')
  }

  readInventoryMenuColors() {
    const $inventoryItem = $('#inventory-item-text-container .item-text-container').first()
    if (!$inventoryItem.length) return;
    const oldClass = $inventoryItem.attr('class')
    $inventoryItem.removeClass('text-hover text-selected')
    this.menuDefaultColor = window.getComputedStyle($inventoryItem[0]).color
    $inventoryItem.addClass('text-hover')
    this.menuSelectedColor = window.getComputedStyle($inventoryItem[0]).color
    $inventoryItem.attr('class', oldClass)
  }

  async mainMenuMouseClickEffect(button) {
    const $button = $(button)
    const wasSelected = $button.hasClass('menu-selected')

    $button.addClass('menu-selected')
    await new Promise(resolve => setTimeout(resolve, 100))
    if (!wasSelected) $button.removeClass('menu-selected')
  }

  refreshMenuSelection() {
    $('#menu-container .menu-nav-item').removeClass('menu-selected')
    $('.menu-save-slot, .menu-load-slot').removeClass('slot-selected')

    if (this.currentPanel == 'load' || this.currentPanel == 'save') {
      const selectedIndex = this.selectedSlotPosition[this.currentPanel]
      if (selectedIndex != null) {
        $(`#menu-${this.currentPanel} .menu-${this.currentPanel}-slot`).eq(selectedIndex).addClass('slot-selected')
      }
    }

    if (this.currentPanel == 'main') {
      const $items = this.getMainMenuItems()
      if (!$items.length) return

      this.mainMenuPosition = Math.max(0, Math.min(this.mainMenuPosition, $items.length - 1))
      $items.eq(this.mainMenuPosition).addClass('menu-selected')
      return
    }

    const $items = this.getPanelItems()
    if (!$items.length) return

    this.panelPosition = Math.max(0, Math.min(this.panelPosition, $items.length - 1))
    $items.eq(this.panelPosition).addClass('menu-selected')
  }

  showPanel(panelName, resetSelection = true) {
    if ( this.saveEditActive && panelName != 'save' ) { this.cancelSaveNameEdit()}

    $('.menu-panel').hide()
    $(`#menu-${panelName}`).show()

    // BUGS
    $('#bugs').toggle(panelName == 'main')
    $('#menu-logo').toggle(panelName == 'main')

    this.currentPanel = panelName

    if (panelName == 'main') { this.refreshMainMenu() } else if (resetSelection) {
      this.panelPosition = 0
      if (panelName == 'information') this.panelPosition = Math.max(0, this.getPanelItems('information').index($('#menu-information [data-bs-toggle="tab"].active')[0]))
      if (panelName == 'load' || panelName == 'save') this.selectedSlotPosition[panelName] = panelName == 'load' ? 0 : null
    }

    if (panelName == 'load' || panelName == 'save') this.refreshSaveSlots();
    if (panelName == 'options') { $('#darkcontrast-button').prop( 'checked', this.options.darkContrast == 0.012 ) }

    this.refreshMenuSelection()
  }

  getSelectedSlotName(type) {
    const selector = type == 'save' ? '#menu-save .menu-save-slot' : '#menu-load .menu-load-slot'
    const selectedIndex = this.selectedSlotPosition[type]
    if (selectedIndex == null) return null

    const $items = $(selector)
    const $selected = $items.eq(selectedIndex)

    return $selected.attr('data-slot') ?? null
  }

  getStorageNameKey(slotName) {
    return `${slotName}_storage_name`
  }

  getSlotStorageName(slotName) {
    if (!this.hasSaveSlot(slotName)) {return 'EMPTY'}
    const storageName = localStorage.getItem(this.getStorageNameKey(slotName))
    return storageName && storageName.trim() ? storageName : 'NO NAME'
  }

  hasSaveSlot(slotName) {
    return localStorage.getItem(slotName) != null
  }

  refreshSaveSlots() {
    for (
      let index = 0;
      index < this.saveSlotCount;
      index++
    ) {
      const slotName = `save${index + 1}`
      const displayName = this.getSlotStorageName(slotName)

      $( `#menu-save .menu-save-slot[data-slot='${slotName}']` ).val(displayName)
      $( `#menu-load .menu-load-slot[data-slot='${slotName}']` ).text(displayName)
    }

    this.refreshMenuSelection()
  }

  startSaveNameEdit() {
    const $items = $('#menu-save .menu-save-slot')
    const $input = $items.eq(this.panelPosition)

    if (!$input.length) return;

    this.saveEditActive = true

    const currentValue = $input.val()

    this.saveEditOriginalName = currentValue == 'EMPTY' ? '' : currentValue;

    $input.prop('readonly', false)
    $input.val(this.saveEditOriginalName)

    $input.focus()
    $input.select()
  }

  cancelSaveNameEdit() {
    if (!this.saveEditActive) return;

    const $items = $('#menu-save .menu-save-slot')
    const $input = $items.eq(this.panelPosition)

    $input.val(
      this.saveEditOriginalName || 'EMPTY'
    )

    $input.prop('readonly', true)
    $input.blur()

    this.saveEditActive = false
    this.saveEditOriginalName = ''

    this.refreshSaveSlots()
  }

  async confirmSaveNameEdit() {
    if (!this.saveEditActive) return;

    const $items = $('#menu-save .menu-save-slot')
    const $input = $items.eq(this.panelPosition)
    const slotName = $input.attr('data-slot')

    if (!slotName) return;
    let storageName = String($input.val() ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!storageName) { storageName = 'NO NAME' }

    $input.val(storageName)
    $input.prop('readonly', true)
    $input.blur()

    this.saveEditActive = false
    this.saveEditOriginalName = ''

    await this.saveGame(slotName, storageName, true)
  }

  hideModal() {
    const element = document.getElementById('topLayer')
    const modal = bootstrap.Modal.getInstance(element)
    if (modal) {
      if (element.contains(document.activeElement)) document.activeElement.blur()
      modal.hide()
    }
  }

  showModal() {
    if (!this.firstInteraction) return;
    const element = document.getElementById('topLayer')
    if (!element) return;
    const modal = bootstrap.Modal.getOrCreateInstance(element, { backdrop: 'static', keyboard: false })
    modal.show()
  }

  startGame() {
    this.pauseMenuMusic()

    this.mainMenuPosition = 0
    this.panelPosition = 0
    this.currentPanel = 'main'

    this.hideModal()

    this.game.play = true
    this.game.currentState = 'game'

    this.game.showHideOptions('game')
    this.resumeGameMusic()
  }

  async open() {
    this.pauseGameMusic()

    if (this.game.playerDead || this.game.finishGameInfoText) {
      this.endGame()
    } else if (this.game.mapLoading) {
      await this.game.loader.saveGame('memory')
    }

    this.optionsChanged = false

    this.mainMenuPosition = 0
    this.panelPosition = 0

    this.game.play = false
    this.game.currentState = 'menu'
    this.game.showHideOptions('menu')

    this.showPanel('main', false)
    this.showModal()
    this.startMenuMusic()
  }

  async saveGame(slotName, storageName = null, changeStorageName = false) {
    if (!this.game.mapLoading) {
      console.log('Error: not loaded map!')

      $('#local-savegame-message').html(
        `<div class="text-center text-danger">Not loaded map!</div>`
      )

      setTimeout(() => {
        $('#local-savegame-message').html('')
      }, 4000)

      return false;
    }

    const previousStorageName = this.getSlotStorageName(slotName)
    const request = await this.game.loader.saveGame('local')

    if (!request) {
      return false;
    }

    const generatedSaveName = this.game.filename
    const generatedSaveData = localStorage.getItem( generatedSaveName )
    if (!generatedSaveData) { return false }
    localStorage.setItem( slotName, generatedSaveData )
    if (generatedSaveName != slotName) { localStorage.removeItem( generatedSaveName ) }

    let finalStorageName = storageName

    if (!changeStorageName) {
      finalStorageName = previousStorageName
      if (finalStorageName == 'EMPTY') { finalStorageName = 'NO NAME' }
    }

    if (finalStorageName != 'NO NAME') { finalStorageName = String( finalStorageName ?? '' ) .toUpperCase() .replace(/[^A-Z0-9]/g, '') }
    if (!finalStorageName) { finalStorageName = 'NO NAME' }

    localStorage.setItem( this.getStorageNameKey(slotName), finalStorageName )

    this.game.filename = slotName
    this.game.ext = 'local'

    $('#local-savegame-message').html(
      `<div class="text-center text-success">${finalStorageName}</div>`
    )

    setTimeout(() => {
      $('#local-savegame-message').html('')
    }, 4000)

    this.refreshSaveSlots()
    this.startGame()

    return true;
  }

  async loadGame(slotName = null) {
    if (slotName) {
      if (!this.hasSaveSlot(slotName)) { return false }
      this.game.filename = slotName
      this.game.ext = 'local'
    }

    if (!this.game.filename || !this.game.ext || ( this.game.ext != 'stuc' && this.game.ext != 'local' )) {
      console.log('Error: Not saved game selected!')

      $('#local-savegame-message').html(`<div class="text-center text-danger">Not saved game selected!</div>`)

      setTimeout(() => {
        $('#local-savegame-message').html('')
      }, 4000);

      return false;
    }

    this.pauseMenuMusic()

    this.hideModal()
    this.game.currentState = 'loading'
    this.game.showHideOptions('loading')
    $('#loading-text').removeClass('text-green text-error').html('Loading...')
    $('#loading-console').empty()
    $('#loading-console-last').empty()
    await new Promise(resolve => setTimeout(resolve, 50))
    this.game.forceClearAllTimers()

    this.game.sound.removeAllPlayedAudio()
    this.game.deleteAllObjectInScene( this.game.scene )
    this.game.deleteAllObjectInScene( this.game.heandScene )

    this.game.loadedLights = []
    this.game.loadedBeings = []
    this.game.loadedHeands = []
    this.game.loadedMeshs = []

    this.game.playerObjects = [
      ...this.game.playerObjectsDefault
    ]

    this.game.playerDeathReset()

    this.game.mapLoading = false

    this.startGame()

    return true;
  }

  update(deltaTime) {
    if (!this.game.$menu.is(':visible')) { this.game.showHideOptions('menu') }
    this.render(deltaTime)
  }

  render(deltaTime) {
    $('.delta-time-menu').html(
      deltaTime.toFixed(0)
    )
  }

  refreshMainMenu() {
    const gameLoaded = this.game.mapLoading

    $('#main-start-button').html( gameLoaded ? 'Resume Game' : 'New Game' )

    if (gameLoaded) {
      $('#main-save-button').css('display', 'block')
      $('#main-end-button').css('display', 'block')
    } else {
      $('#main-save-button').hide()
      $('#main-end-button').hide()
    }

    const $items = this.getMainMenuItems()

    if (this.mainMenuPosition >= $items.length) this.mainMenuPosition = Math.max(0,$items.length - 1)

    this.refreshMenuSelection()
  }

  newGame() {
    this.game.filename = 'cottage'
    this.game.ext = 'mtuc'
    this.game.mapLoading = false

    this.startGame()
  }

  endGame() {
    this.pauseMenuMusic()

    this.game.forceClearAllTimers()
    this.game.sound.removeAllPlayedAudio()
    this.game.deleteAllObjectInScene( this.game.scene )
    this.game.deleteAllObjectInScene( this.game.heandScene )

    this.game.loadedLights = []
    this.game.loadedBeings = []
    this.game.loadedHeands = []
    this.game.loadedMeshs = []

    this.game.playerObjects = [
      ...this.game.playerObjectsDefault
    ]

    this.game.playerDeathReset()
    this.game.mapVariableReset()

    this.game.mapLoading = false
    this.game.filename = 'cottage'
    this.game.ext = 'mtuc'

    this.game.play = false
    this.game.currentState = 'menu'

    this.mainMenuPosition = 0
    this.panelPosition = 0

    this.showPanel('main', false)
    this.startMenuMusic()
  }

  async resumeGame() {
    if (!this.optionsChanged) {
      this.startGame()
      return;
    }

    this.pauseMenuMusic()

    this.game.forceClearAllTimers()
    this.game.sound.removeAllPlayedAudio()
    this.game.deleteAllObjectInScene(this.game.scene)
    this.game.deleteAllObjectInScene(this.game.heandScene)

    this.game.loadedLights = []
    this.game.loadedBeings = []
    this.game.loadedHeands = []
    this.game.loadedMeshs = []

    this.game.playerDeathReset()

    this.game.filename = 'memory'
    this.game.ext = 'memory'
    this.game.mapLoading = false

    this.optionsChanged = false

    this.startGame()
  }

  pauseGameMusic() {
    const musicData = this.game.loadedSounds.find(sound => sound.id == 400 /* game-music */)
    if (!musicData) return;

    this.game.activePlayedSounds.forEach(audio => {
      if (audio?.buffer == musicData.buffer && audio.isPlaying) audio.pause()
    })
  }

  resumeGameMusic() {
    if (!$('#music-button').prop('checked') || !this.game.mapLoading) return

    const musicData = this.game.loadedSounds.find(sound => sound.id == 400 /* game-music */)
    if (!musicData) return;

    const music = this.game.activePlayedSounds.find(audio => audio?.buffer == musicData.buffer && audio.context == this.game.listener.context)

    if (music) {
      if (!music.isPlaying) music.play()
    } else {
      this.game.sound.play(400 /* game-music */, { volume: 0.2, loop: true })
    }
  }

  musicOptions() {
    const musicOn = $('#music-button').prop('checked')

    this.game.music = musicOn

    const musicData = this.game.loadedSounds.find(sound => sound.id == 400 /* game-music */)

    if (!musicData) return;

    if (musicOn) {
      const alreadyPlaying = this.game.activePlayedSounds.some(audio => audio?.buffer == musicData.buffer && audio.isPlaying)
      if (!alreadyPlaying && this.game.mapLoading && this.game.currentState == 'game') this.game.sound.play(1, { volume: 0.2, loop: true });
    } else {
      this.game.activePlayedSounds.forEach(
        audio => {
          if (audio?.buffer == musicData.buffer) {
            if (audio.isPlaying) { audio.stop() }
            audio.disconnect()
          }
        }
      )

      this.game.activePlayedSounds = this.game.activePlayedSounds.filter( audio => audio?.buffer != musicData.buffer )
    }
  }

  startMenuMusic() {
    if (!this.firstInteraction || this.game.currentState != 'menu' || !$('#menu-music-button').prop('checked')) return;

    this.game.listener.context.resume()

    if (this.menuMusic && this.menuMusic.context != this.game.listener.context) {
      this.menuMusic = null
    }

    if (this.menuMusic) {
      if (!this.menuMusic.isPlaying) this.menuMusic.play()
      return
    }

    const musicData = this.game.loadedSounds.find(sound => sound.id == 401)
    if (!musicData) return

    this.game.sound.play(401, /* menu-music */ { loop: true })

    this.menuMusic = this.game.activePlayedSounds.find(audio => audio?.buffer == musicData.buffer && audio.context == this.game.listener.context) ?? null

    if (this.menuMusic) this.menuMusic.offset = this.menuMusicOffset % musicData.buffer.duration
  }

  pauseMenuMusic() {
    if (!this.menuMusic) return;

    if (this.menuMusic.isPlaying) this.menuMusic.pause()
    this.menuMusicOffset = this.menuMusic.offset
  }
}