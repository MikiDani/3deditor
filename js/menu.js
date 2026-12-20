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

    this.devTools = true //!!!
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
      darkContrast: 0.004,
      transparency: false,
    }

    this.buildHtml()
    this.init()
  }

  buildCheckbox(id, text, checked = false) {
    const path = 'm 56,963 c -102,122 6,9 7,9 17,-5 -66,69 -38,52 122,-77 -7,14 18,4 29,-11 45,-43 23,-4'.replace(/-?\d+/g, value => Number(value) + Math.floor(Math.random() * 7) - 5)

    return `
    <input type="checkbox" class="menu-checkbox" id="${id}" ${checked ? 'checked' : ''}>
    <label for="${id}">
      <svg width="45" height="45" viewBox="0 0 95 95">
        <rect x="30" y="20" width="50" height="50" stroke="black" fill="none" />
        <g transform="translate(0,-952.36222)">
          <path d="${path}" stroke="black" stroke-width="7" fill="none" class="menu-checkbox-path">
        </g>
      </svg>
      <span>${text}</span>
    </label>`
  }

  buildRadio(name, value, text, checked = false, labelClass = '') {
    const id = `${name}-${value}`
    const path = 'm 56,963 c -102,122 6,9 7,9 17,-5 -66,69 -38,52 122,-77 -7,14 18,4 29,-11 45,-43 23,-4'.replace(/-?\d+/g, value => Number(value) + Math.floor(Math.random() * 7) - 5)

    return `
    <input type="radio" class="menu-checkbox" id="${id}" name="${name}" value="${value}" ${checked ? 'checked' : ''}>
    <label for="${id}" class="${labelClass}">
      <svg width="45" height="45" viewBox="0 0 95 95">
        <circle cx="55" cy="45" r="25" stroke="black" fill="none" />
        <g transform="translate(0,-952.36222)">
          <path d="${path}" stroke="black" stroke-width="7" fill="none" class="menu-checkbox-path" />
        </g>
      </svg>
      <span>${text}</span>
    </label>`
  }

  buildHtml() {
    const saveSlots = Array.from({ length: this.saveSlotCount }, (_, index) => {
      const slotName = `save${index + 1}`
      return `<input type="text" class="menu-save-slot menu-nav-item w-100 mb-2" data-slot="${slotName}" value="EMPTY" maxlength="24" readonly>`
    }).join('')

    const loadSlots = Array.from({ length: this.saveSlotCount }, (_, index) => {
      const slotName = `save${index + 1}`
      return `<div class="menu-load-slot menu-nav-item w-100 mb-2" data-slot="${slotName}">EMPTY</div>`
    }).join('')

    this.game.devTools = this.devTools
      ? `<div class="my-3">--- Develop Tools ---</div>
      <div class="menu-option-row menu-nav-item my-3" data-option="lights">
        ${this.buildCheckbox('lights-button', 'All Lights On', this.game.lightsOn)}
      </div>
      <div class="menu-option-row menu-nav-item my-3" data-option="gravity">
        ${this.buildCheckbox('gravity-button', 'Gravity', this.game.gravity)}
      </div>
      <div class="menu-option-row menu-nav-item my-3" data-option="ghost">
        ${this.buildCheckbox('ghost-button', 'Ghost Mode', this.game.ghostMode)}
      </div>
      <div class="menu-option-row menu-nav-item my-3" data-option="render">
        ${this.buildCheckbox('render-button', 'Render Info', this.renderInfo)}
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
                    <div class="w-100 text-center">
                      <button class="menu-back-button menu-text-font menu-nav-item btn btn-dark mt-3">Back</button>
                    </div>
                  </div>
                  <div id="menu-save" class="menu-panel menu-text-font-2" style="display:none;">
                    <div class="menu-text-title text-center w-100 mb-3">Save Game</div>
                    <div id="local-savegame-save-list" class="d-flex flex-column justify-content-start align-items-center mb-3">${saveSlots}</div>
                    <button id="local-savegame-button" class="btn menu-save-button menu-text-font menu-nav-item text-uppercase w-100 mb-2">Save</button>
                    <div class="w-100 text-center">
                      <button class="menu-back-button menu-text-font menu-nav-item btn btn-dark mt-3">Back</button>
                    </div>
                  </div>
                  <div id="menu-options" class="menu-panel menu-text-font-2" style="display:none;">
                    <div class="menu-text-title text-center w-100">Options</div>
                    <div class="papper-bg p-0 py-1 my-4 text-center">
                      <div class="papper-bg-top"></div>
                      <div class="papper-bg-bottom"></div>
                      <div class="papper-text">
                        <div class="text-center fs-3 fw-bold hand-font menu-text-green1" style="letter-spacing:5px;">Gameplay</div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="hints">
                          ${this.buildCheckbox('hints-button', 'Hints')}
                        </div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="autohide">
                          <div class="mb-2">Auto-hide messages</div>
                          ${this.buildRadio('auto-hide-messages', '0', 'Off', true, 'me-2')}
                          ${this.buildRadio('auto-hide-messages', '3', '3s', false, 'me-2')}
                          ${this.buildRadio('auto-hide-messages', '5', '5s', false, 'me-2')}
                          ${this.buildRadio('auto-hide-messages', '10', '10s')}
                        </div>
                        <div class="text-center mt-3 fs-3 fw-bold hand-font menu-text-green1" style="letter-spacing:5px;">Audio</div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="music">
                          ${this.buildCheckbox('music-button', 'Music On')}
                        </div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="menumusic">
                          ${this.buildCheckbox('menu-music-button', 'Menu Music On')}
                        </div>
                        <div class="text-center mt-3 fs-3 fw-bold hand-font menu-text-green1" style="letter-spacing:5px;">Graphics</div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="darkcontrast">
                          ${this.buildCheckbox('darkcontrast-button', 'Maximum dark contrast', true)}
                        </div>
                        <div class="menu-option-row menu-nav-item my-1" data-option="transparency">
                          ${this.buildCheckbox('transparency-button', 'Transparency')}
                        </div>
                       <div id="distance-mode-container" class="menu-option-row menu-nav-item my-1" data-option="distance">
                          <div class="mb-2">Distance Mode</div>
                          ${this.buildRadio('distance-mode', 'best', 'Best', false, 'me-2')}
                          ${this.buildRadio('distance-mode', 'medium', 'Medium', false, 'me-2')}
                          ${this.buildRadio('distance-mode', 'low', 'Low', true)}
                        </div>
                        ${this.game.devTools}
                      </div>
                    </div>
                    <div class="w-100 text-center">
                      <button class="menu-back-button menu-text-font menu-nav-item btn text-uppercase mt-2">Back</button>
                    </div>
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
                            <div class="menu-text-green1 fw-bold mx-5 mt-3">This game is a "First-Person Point-and-Click Survival Horror". You might ask what that means. My simple definition is this: a game where you see the world through the character's eyes and use clicks to gather information and interact with your surroundings (LOOK/USE mode). You explore locations, collect items, solve simple puzzles, and try to move forward in the story. The diary entries you find during the game help you understand the story and give you useful hints on how to continue.</div>
                            <div class="menu-text-title2 mt-4 mb-2">My inspiration</div>
                            I'm TuccMann, a web developer. That explains why I develop games for browsers. I mainly recommend this game to retro gaming fans who, like me, were kids in the early nineties, and of course to anyone else who goes down the rabbit hole...<br>
                            Even when I was young, while playing my favourite games at the time, I began to develop a desire, without really realising it, to recreate the technical solutions that were major steps forward in gaming back then. I started asking myself, "How did they do this?" I have never been able to let go of that curiosity. My current game is also a result of that curiosity, which has been with me since childhood.<br><br>
                            When I was a kid, text adventure games were very popular alongside action and platform games (and many other game genres). For some reason, platform games were never really my thing, and I found text adventures boring. But what really caught my attention and what I grew to love was an unusual combination: the point-and-click adventure games released by Lucasfilm Games, built on the SCUMM engine. A game where you walk around and interact through text at the same time. Maniac Mansion, Zak McKracken, Monkey Island. Their fantastic humour and unique click-based gameplay drew me in. I first discovered this style of gameplay on the C64.<br><br>
                            Then came the PC era. When I got my hands on Wolf3D, I was so amazed by its three-dimensional, "realistic" world rendered in perspective that it completely changed the way I looked at games from then on.<br><br>
                            I had already seen a 3D tank game made of polygons without textures (Battlezone 1984), but it felt too cold to me, and tanks didn't excite me either. And let's not forget Dark Side (1988), where I started to get a small idea of what could be great about a 3D game, but it still felt like a confusing mess to me. Neither of these games made me feel what Wolf3D did. The platform and isometric games that were popular at the time became less interesting to me, and whenever a new FPS came out, it beat all the other games.<br><br>
                            Alone in the Dark was released that same year (1992), and for me, it was also one of the greatest games. It was the first polygon-based 3D game that felt like a movie rather than a cold, lifeless world, not to mention its fantastic atmosphere. I also had a Sound Galaxy (8 bit) sound card in my computer, and thanks to its sounds, it provided at least 40 percent of the experience. I remember playing the game over and over again until I reached the same point where I always got stuck because I had no walkthrough. I loved the inventory at least as much as the game itself, especially the way the items could move as you interacted with them. You'll see that I can't deny its influence when you try the inventory in my game.<br><br>
                            "First-Person Point-and-Click Adventure Game". I still can't understand why this style of gameplay didn't become popular in the mid-nineties. The technology was already there in the years after Doom. All they had to do was replace the shooter gameplay with the point-and-click gameplay that was still very popular at the time. We could have had great-looking games with exciting stories, but for some reason, these two styles never came together when everything needed to make it happen was available. It remains a mystery to me. You could perhaps try to fit The Elder Scrolls games into this category, but to me, they don't really belong there because they focused on something else: they were first-person RPGs. They couldn't break away from the fantasy world of AD&D. Back then, I only came across one game that tried this: Normality (1996). It was a first-person point-and-click adventure game with pleasantly dry humour and none of the aggression typical of action games. I loved it. At the time, I was sure more games like it would follow, but I was wrong. With my game, I would like to bring this forgotten branch of gaming back to life and reopen this dead end...
                            <div class="d-flex justify-content-center align-items-center nimbus-font mb-3">
                              <span class="nimbus-font fw-bold menu-text-green2 fs-5">That's how I created</span>
                              <div class="icon-cottage"></div>
                              <span class="nimbus-font fw-bold menu-text-green2 fs-5 mx-3 px-3"></span>
                            </div>
                            Even before I had a specific story in mind, I knew how I wanted to build the game. I wanted to create a 3D engine similar to the basic technology behind Quake, but instead of a shooter, I wanted to make a game built around point-and-click adventure elements.<br><br>
                            Now that you know what inspired me, I hope you'll enjoy the game. If you're a "retro" gaming fan, I'm sure you'll appreciate it. Don't start playing with high expectations, but if you like it, buy me a coffee!
                            <div class="d-flex justify-content-center align-items-center">
                              <a href="https://tuccmann.donably.com/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">
                                <div class="d-inline-block icon-donably"></div>
                              </a>
                              <a href="https://tuccmann.donably.com/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">
                                <span>https://tuccmann.donably.com/</span>
                              </a>
                            </div>
                            Development continues, and behind the scenes, my next project is sure to be in the works...
                            <br><br>
                            <div class="menu-text-title2 my-3">The games that inspired me:</div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-maniac-mansion"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Maniac_Mansion" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Maniac Mansion (1987)</a> - The father of point-and-click games. A game that shaped my childhood and brought me a lot of joy.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-alone-in-the-dark"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Alone_in_the_Dark_(1992_video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Alone in the Dark (1992)</a> - A groundbreaking survival horror game. I think this was the first time art and polygon graphics came together. It left such a strong impression on me that I play through it every few years.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-normality"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Normality_(video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Normality (1996)</a> - This is what I missed in the 2000s. A first-person 3D adventure game with classic item-based gameplay and a great sense of humour.
                              </div>
                            </div>
                            <div class="row g-0 d-flex justify-content-center align-items-center">
                              <div class="col-4 d-flex justify-content-center align-items-center py-3">
                                <div class="icon-quake"></div>
                              </div>
                              <div class="col">
                                <a href="https://en.wikipedia.org/wiki/Quake_(video_game)" class="link-colors fw-bold nimbus-font fs-6" target="_blank">Quake (1996)</a> - A groundbreaking game from ID. No more sprites, just fully three-dimensional objects.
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
                            <div class="menu-text-title2 mt-0 mb-2">Development</div>
                            I always knew that one day I would have the chance to explore how game engines work and understand their basics and structure. After building my raycaster engine (<a href="https://ancientlaw.tuccmann.com/" target="_blank" class="link-colors fw-bold text-uppercase">Ancient Law</a>), I looked for the next challenge I wanted to take on.<br><br>
                            I decided that after building the Wolf3d raycaster engine, I would skip the technological step that Doom represented. I made this decision because I wanted to skip the use of sprites, which were used because of the limited power of computers at the time, as well as the basics of level editing based on two axes. I was more interested in how to move beyond these solutions and achieve full 3D rendering. So that became my goal.<br><br>
                            I started developing the game in December 2024. My goal was to learn, so I did not use generative AI to write the code during development. AI chat did help me solve some problems, but I fixed and integrated the code myself. The slow performance of the engine and any bugs it may have are the result of my own work as a developer. I wanted this project to still reflect my own human coding. I wanted to have one more piece of code that I could look back on later and know that I had worked through it all on my own.<br><br>
                            I managed to implement full 3D rendering in the game editor. I got a lot of help from the 3D rendering videos by <a href="https://www.youtube.com/@javidx9" target="_blank" class="link-colors fw-bold text-uppercase">David Barr (javidx9)</a>. Many thanks to him!
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-javidx9"></div>
                              <a href="https://www.youtube.com/watch?v=ih20l3pJoeU" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://www.youtube.com/watch?v=ih20l3pJoeU</a>
                            </div>
                            <div class="menu-text-title2 my-3">TuccMann Tech2 Engine</div>
                            I built my own editor for the game. Or more precisely, I built a game for my editor. Using the basics explained in David's videos, I created my own rendering engine. It's slow, pixelated, and doesn't even support lighting, but it's my own engine! I enjoyed building it while learning and understanding the basics of perspective rendering. It was perfect for understanding and applying the basics and learning how the projection matrix works. Not to mention all the other work: building the structure of the editor and setting up how model data is stored. If you download it from GitHub, you can use all its features, but you can also try it here without the save function:
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-tm-tech2"></div>
                              <a href="https://cottage.tuccmann.com/tmeditor.php/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">TuccMann Tech2 Editor</a>
                            </div>
                            If you try the editor, my own engine runs in the 3D view window. Along with 3D rendering, I also designed and implemented the animation logic for 3D objects (items and enemies) myself. To do this, I had to look into how interpolation between animation frames worked in the first Alone in the Dark. You can try this in the editor too, for example by loading an enemy whose animation frames I have already created.<br><br>
                            However, to make a game that the average person can actually enjoy, I use <strong class="menu-text-green2 text-uppercase">threejs</strong> to process and render the data saved in the editor in the game's "front-end" engine.<br>
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-threejs"></div>
                              <a href="https://threejs.org/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://threejs.org/</a>
                            </div>
                            Three.js can do much more than I use it for, but I wanted to stick to my own way of handling models that I had developed in the editor. My engine is based entirely on rendering textured triangles. Besides rendering triangles in 3D, I also used the lighting features of Three.js (my game only uses PointLight light sources), and I used it to play 3D sounds as well. I was especially glad that I didn't have to write a separate sound system, although otherwise I would probably have continued developing the sound module from my game (Ancient Law).
                            <div class="menu-text-title2 my-3">Sounds</div>
                            All the sounds in the game can be found in the sounds folder. I downloaded the sounds used in the game from Pixabay, then edited and processed the raw audio files to create the final sounds.
                            <div class="d-flex justify-content-center align-items-center">
                              <div class="icon-pixabay"></div>
                              <a href="https://pixabay.com/sound-effects/" class="link-colors fw-bold nimbus-font fs-6" target="_blank">https://pixabay.com/sound-effects/</a>
                            </div>
                            <div class="my-3">The music in the game was made by a friend of mine, <a href="https://dimitrepeat.bandcamp.com/" class="link-colors fw-bold text-uppercase nimbus-font fs-6" target="_blank">dimitrepeat</a>. Parts of his tracks were included in the game with his permission.</div>
                            <div class="menu-text-title2 my-3">Graphics</div>
                            I found the source images for the game's textures on the internet or generated them with ChatGPT, depending on what I needed while designing the levels, inventory, menus, and models. After generating the images, I edited them until I was happy with the result. I adjusted the histogram of each image individually and then resized the images to suit the game. For textures, I tried to use sizes between 64 and 512 pixels.<br><br>
                            Because of all the editing work, I feel that the graphics are my own. Although I didn't draw them myself, I put a lot of work into creating and applying the textures. I also created the graphics for the menu and inventory in the same way. You can find them in the data/ and img/ folders in PNG format.
                            <div class="menu-text-title2 my-3">The Story</div>
                            My friend ChanJackie helped me come up with the main story and the puzzles. We started creating the world together two years ago, when I told him I was getting ready to build the foundations of a 3D game engine. We shared ideas several times, both over the phone and in person, about what kind of world the game should take place in. Once we had a rough idea of the world, we started throwing around ideas for different pieces of the puzzles. We began working out the actual puzzle elements when I built the basic layout of the house and the yard in my editor around Christmas 2025. We came up with most of the puzzles together, too. Many thanks to him!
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

    $('#transparency-button').on('click', event => {
      const $this = $(event.currentTarget)
      this.options.transparency = $this.prop('checked')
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
      if (this.saveEditActive) {
        await this.confirmSaveNameEdit()
        return;
      }

      const slotName = this.getSelectedSlotName('save')
      if (!slotName) return;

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
      const $items = $('#menu-save .menu-save-slot')
      const index = $items.index(event.currentTarget)

      if (this.saveEditActive) {
        if (this.panelPosition == index) return;
        this.cancelSaveNameEdit()
      }

      this.panelPosition = index
      this.selectedSlotPosition.save = this.panelPosition

      this.refreshMenuSelection()
      this.startSaveNameEdit()
    })

    $(document).on('input', '.menu-save-slot', event => {
      if (!this.saveEditActive) return;
      const value = String($(event.currentTarget).val() ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34)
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

      if (!$(event.target).closest('input, label').length) {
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
      await this.endGame()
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

    if (optionName == 'transparency') {
      $('#transparency-button').trigger('click')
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
    if (panelName == 'options') {
      $('#darkcontrast-button').prop('checked', this.options.darkContrast == 0.012)
      $('#transparency-button').prop('checked', this.options.transparency)
    }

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
    const length = $input.val().length
    $input[0].setSelectionRange(length, length)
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

    this.game.showHideOptions(this.game.mapLoading ? 'game' : 'loading')
    this.resumeGameMusic()
  }

  async open() {
    this.pauseGameMusic()

    if (this.game.playerDead || this.game.finishGameInfoText) {
      await this.endGame()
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

  async endGame() {
    this.pauseMenuMusic()

    this.hideModal()
    this.game.currentState = 'loading'
    this.game.showHideOptions('loading')
    $('#loading-text').removeClass('text-green text-error').html('Loading...')

    await new Promise(resolve => setTimeout(resolve, 50))

    this.game.forceClearAllTimers()
    this.game.sound.removeAllPlayedAudio()
    this.game.deleteAllObjectInScene(this.game.scene)
    this.game.deleteAllObjectInScene(this.game.heandScene)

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
    this.game.showHideOptions('menu')
    this.showModal()
    this.startMenuMusic()
  }

  async resumeGame() {
    if (!this.optionsChanged) {
      this.startGame()
      return;
    }

    this.pauseMenuMusic()

    this.hideModal()
    this.game.currentState = 'loading'
    this.game.showHideOptions('loading')
    $('#loading-text').removeClass('text-green text-error').html('Loading...')

    await new Promise(resolve => setTimeout(resolve, 50))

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