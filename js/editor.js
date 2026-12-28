import { Graphics } from './editor-graphics.js'
import { Textures, Vec3D, Vec2D, Mesh, Triangle, Light, Being } from './data.js'

class ViewWindow {
  constructor(name, vX, vY, ratio = 350, frequent = 20, showDots = true, showGrid = true, posX = this.canvas.width / 2, posY = this.canvas.height / 2) {
    this.name = name
    this.vX = vX
    this.vY = vY
    this.canvas = (document.getElementById(this.name)) ? document.getElementById(this.name) : null;
    this.posX = posX
    this.posY = posY
    this.ratio = ratio
    this.frequent = frequent
    this.showDots = showDots
    this.showGrid = showGrid

    if (this.canvas) {
      this.ctx = this.canvas.getContext("2d")
      this.ctx.imageSmoothingEnabled = false
      this.ctx.lineCap = 'round'
      this.ctx.lineJoin = 'round'
    } else {
      console.error(`${name} is not isset!`)
    }
  }
}

class AnimAction {
  static instanceCount = 0;
  static eventIdCounter = 0;

  constructor(newId = null) {
    AnimAction.instanceCount = (AnimAction.instanceCount || 0) + 1;
    this.id = newId ?? AnimAction.instanceCount;
    this.name = `Animation Action-${this.id}`;
    this.conditions = {
      click: true,
      distance_far: null,
      distance_near: null,
      issetobjects: [],
      failed_text: '',
      success_text: '',
      success: false,
    };
    this.events = [];
  }

  addNewEvent() {
    AnimAction.eventIdCounter++;

    // EXAMPLE
    // this.newEvent = {
    //   id: AnimAction.eventIdCounter,
    //   name: 'New-event-' + AnimAction.eventIdCounter,
    //   timer: 0,                           // integer
    //   autoswitch: false,                  // bolean
    //   interval: [true, 3],                // array
    //   addobjects: ['apple', 'banana'],    // array
    //   playsounds: ['ding', 'dong'],       // array
    //   moveactions: [[0, 0],[1, 1]],       // mash id  / movefx id
    //   lightfx: [[1, 0],[1, 1]],           // light id / lightfx id
    //   beingfx: [[1, 0],[1, 1]],           // being id / beingfx id
    // }

    this.newEvent = {
      id: AnimAction.eventIdCounter,
      name: 'New-event-' + AnimAction.eventIdCounter,
      timer: 0,                             // integer
      autoswitch: null,                     // bolean
      interval: [false, 0],                 // array
      addobjects: [],                       // array
      playsounds: [],                       // array
      moveactions: [],                      // mash id  / movefx id
      lightfx: [],                          // light id / lightfx id
      beingfx: [],                          // being id / beingfx id
    }
    this.events.push(this.newEvent)
  }

  static findActionById(clone, id) {
    const data = clone.map.actions.find(data => data.id == id);
    return data ? Object.assign(new AnimAction(), data) : null;
  }

  static findEventById(action, eventId) {
    const data = action.events.find(data => data.id == eventId);
    return data ? data : null;
  }

  static getInstanceCount() {
    return AnimAction.instanceCount;
  }
  
  static setInstanceCount(value) {
    AnimAction.instanceCount = value;
  }

  static getEventIdCounter() {
    return AnimAction.eventIdCounter;
  }
  
  static setEventIdCounter(value) {
    AnimAction.eventIdCounter = value;
  }
}

class Editor {
  constructor () {
    this.inputTimeout

    this.map = {}
    this.gamedata = {}

    this.text = new Textures()

    this.options = {
      refreshTime: 5,
      fill: false,
      textured: true,
      grid: false,
      moveScale: 0.05,
      rotateScale: 0.1,
      uvLocketSwitch: false,
      showAllLights: true,
      showAllbeings: true,
      grebsLast: false,
      origo: new Vec3D(0,0,0),
    }

    this.animationPlayState = false;
    this.animationRepeatState = false;

    this.getClipboardMemory()

    this.mapMemory = []
    this.textureDir = []

    this.beingsList = []

    this.keys = {}
    this.selectedView = null
    this.textureRatio = 1
    this.textureRatioU = 1
    this.textureRatioV = 1

    this.mapVariableReset()
    this.mouseVariableReset()
    this.resetMouseAddTri()
    this.resetMouseAddRec()

    this.newTriSide = true
    this.texturesOpenCLoseButton = false

    this.init()
  }

  mouseVariableReset() {
    this.mouse = {
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0,
      mode: 'move', // move, point, triangle
      selectedLightId: null,
      selectedLightData: {},
      selectedBeingId: null,
      selectedBeingData: {},
      selectedMeshId: null,
      selectedMeshData: null,
      isMouseDown: false,
      addTri: {},
      addRec: {},
      selectedTri: {},
      selectedLock: {},
      selectedAnimationIndex: null,

      moveTriPoint: null,
    }
  }

  mapVariableReset(ext = 'mtuc') {
    this.typeShowHide(ext)

    delete this.map
    this.map = null

    if (ext == 'mtuc') { 
      return this.map = {
        type: 'map',
        aid: 0,
        data: [[]],
        structure: [],
        actions: [],
        objects: [],
        beings: [],
        lights: [],
        player: {
          x:0,
          y:0,
          z:0,
          fYaw:0,
          fXaw:0,
        }
      }
    } else if (ext == 'otuc') {
      return this.map = {
        type: 'object',
        aid: 0,
        data: [[]],
        structure: [],
        animations: [],
        ratio: 1,
        player: {
          x:0,
          y:0,
          z:0,
          fYaw:0,
          fXaw:0,
        }
      }
    }
  }

  typeShowHide(ext) {
    if (ext == 'mtuc') {
      $("#animations").hide(); $("#lights").show(); $("#beings").show();
      $('.menu-text-border.modal-button[data-mode="gameactions"]').show(); $("#actions").show();
      $("#modal-ext").val("mtuc");
    } else if (ext == 'otuc') {
      $("#lights").hide(); $("#beings").hide(); $("#animations").show();
      $('.menu-text-border.modal-button[data-mode="gameactions"]').hide(); $("#actions").hide();
      $("#modal-ext").val("otuc");
    }
  }

  fileExtensionChange(ext) {
    if (ext == 'mtuc') {
      this.map.type = 'map'
      if (!this.map.actions) this.map.actions = [];
      if (!this.map.objects) this.map.objects = [];
      if (!this.map.lights) this.map.lights = [];

      if (this.map.animations) delete this.map.animations;
      if (this.map.ratio) delete this.map.ratio;
    } else if (ext == 'otuc') {
      this.map.type = 'object'
      if (this.map.actions) delete this.map.actions;
      if (this.map.objects) delete this.map.objects;
      // if (this.map.lights) delete this.map.lights; // LAMP, LIGHTER

      if (!this.map.animations) this.map.animations = [];
      if (!this.map.ratio) this.map.ratio = 1;
    }

    this.refreshFrameSelect()
    this.refreshLightsList()
    this.refreshBeingsList()
    this.refreshObjectList()
    this.fullRefreshCanvasGraphics()
    this.typeShowHide(ext)
  }

  centerCanvases() {
    setTimeout(() => {
      const keyF6 = $(".reset-center-button[data-name='XYview-canvas']"); keyF6.trigger('click');
      const keyF7 = $(".reset-center-button[data-name='XZview-canvas']"); keyF7.trigger('click');
      const keyF8 = $(".reset-center-button[data-name='ZYview-canvas']"); keyF8.trigger('click');
    }, 20)
  }

  async init() {
    this.startTime = performance.now()
    let consolePrint = false // print in console

    let response = await fetch('config.json')
    this.gamedata = await response.json()
    if (consolePrint) {
      console.log('LOADED GAMEDATA:')
      console.log(this.gamedata)
    }

    await this.loadTextures()
    if (consolePrint) {
      console.log('LOADED TEXTURES:')
      console.log(this.text.pic)
    }

    // FIRST LOAD
    if (true) {
      await this.loadMapData()

      // PLAYER POSITION COMPENSATION
      if (this.map.player) {        
        this.map.player.z = this.map.player.z + 5
        this.map.player.fYaw = -this.map.player.fYaw
      }

      if (consolePrint) {
        console.log('LOADING MAP DATAS:')
        console.log(this.map.aid)
        console.log(this.map.data[this.map.aid])
        console.log(this.map.structure)
        console.log(this.map?.player)

        if (this.map.actions) console.log(this.map.actions)
        if (this.map.lights) console.log(this.map.lights)
        if (this.map.animations) console.log(this.map.animations)
      }
    }

    this.refreshFrameSelect()

    this.graph = new Graphics(this.text, this.keys, this.options, this.map, this.findMeshById, this.findMeshParent, this.map.player)

    this.refreshPlayerPos('refresh')

    this.views = {
      // name, vX, vY, ratio, frequent, showDots, showGrid
      'XYview-canvas': new ViewWindow('XYview-canvas', 'x', 'y', this.editorData?.views?.['XYview-canvas']?.ratio, this.editorData?.views?.['XYview-canvas']?.frequent, this.editorData?.views?.['XYview-canvas']?.showDots, this.editorData?.views?.['XYview-canvas']?.showGrid, this.editorData?.views?.['XYview-canvas']?.posX, this.editorData?.views?.['XYview-canvas']?.posY),
      'XZview-canvas': new ViewWindow('XZview-canvas', 'x', 'z', this.editorData?.views?.['XZview-canvas']?.ratio, this.editorData?.views?.['XZview-canvas']?.frequent, this.editorData?.views?.['XZview-canvas']?.showDots, this.editorData?.views?.['XZview-canvas']?.showGrid,  this.editorData?.views?.['XZview-canvas']?.posX, this.editorData?.views?.['XZview-canvas']?.posY),
      'ZYview-canvas': new ViewWindow('ZYview-canvas', 'z', 'y', this.editorData?.views?.['ZYview-canvas']?.ratio, this.editorData?.views?.['ZYview-canvas']?.frequent, this.editorData?.views?.['ZYview-canvas']?.showDots, this.editorData?.views?.['ZYview-canvas']?.showGrid,  this.editorData?.views?.['ZYview-canvas']?.posX, this.editorData?.views?.['ZYview-canvas']?.posY),
    }

    // VIEW-SCREEN OPTIONS
    Object.entries(this.views).forEach(([name, value]) => {

      let funcKey
      if (this.views[name].vX =='x' && this.views[name].vY == 'y') funcKey = 'F2';
      else if (this.views[name].vX =='x' && this.views[name].vY == 'z') funcKey = 'F3'
      else if (this.views[name].vX =='z' && this.views[name].vY == 'y') funcKey = 'F4'

      let element = `
      <div class="top-screen-options">
        <div class="left-side">
          <div class="side-row">
              <span><strong class="text-uppercase">View ${this.views[name].vX}/${this.views[name].vY}(${funcKey})</strong></span><span class="reset-center-button" data-name="${name}" title="Reset to default center.">&#9679;</span>
          </div>
          <div class="side-row">
              <span>Ratio:</span><input type="number" name="ratio" data-name="${name}" min="0" max="5000" step="50" value="${this.views[name].ratio}">
          </div>
          <div class="side-row">
              <span>Freq.:</span>
              <select name="frequent" data-name="${name}">
                <option value="5" ${this.views[name].frequent == '5' ? 'selected' : ''}>5</option>
                <option value="10" ${this.views[name].frequent == '10' ? 'selected' : ''}>10</option>
                <option value="20" ${this.views[name].frequent == '20' ? 'selected' : ''}>20(d)</option>
                <option value="40" ${this.views[name].frequent == '40' ? 'selected' : ''}>40</option>
                <option value="80" ${this.views[name].frequent == '80' ? 'selected' : ''}>80</option>
                <option value="160" ${this.views[name].frequent == '160' ? 'selected' : ''}>160</option>
              </select>
          </div>
           <div class="d-flex justify-content-center align-items-start">&nbsp</div>
           <div class="d-flex justify-content-center align-items-start">
            <button class="ratio-buttons" data-name="${name}" data-ratio="10">10</button>
            <button class="ratio-buttons" data-name="${name}" data-ratio="50">50</button>
            <button class="ratio-buttons" data-name="${name}" data-ratio="250">250</button>
            <button class="ratio-buttons" data-name="${name}" data-ratio="500">500</button>
          </div>
        </div>
        <div class="right-side">
          <div class="side-row">
              <span>Fullscr.:</span><button type="button" class="view-buttons" name="${name}" value="false">OFF</button>
          </div>
          <div class="side-row">
              <span>Dots:</span><button type="button" class="dots-buttons" data-name="${name}" value="true">ON</button>
          </div>
          <div class="side-row">
              <span>Grid:</span><button type="button" class="grid-buttons" data-name="${name}" value="true">ON</button>
          </div>
          <div class="side-row">
              <span class="text-start text-mini">Grid value: </span><span class="text-center text-mini data-grid-value" data-name="${name}"></span>
          </div>
          <div class="d-flex justify-content-center align-items-start">
            <button class="ratio-buttons" data-name="${name}" data-ratio="1000">1000</button>
            <button class="ratio-buttons" data-name="${name}" data-ratio="2500">2500</button>
            <button class="ratio-buttons" data-name="${name}" data-ratio="5000">5000</button>
          </div>
        </div>
      </div>`;
      $(`#axis-container`).append(element)
    });

    if (this.editorData.options) {
      this.refreshLightsShowHideButton()
      this.refreshBeingsShowHideButton()
    }

    this.saveMapMemory('init')
    this.initInputs()
    this.refreshLightsList()
    this.refreshObjectList()
    this.fullRefreshCanvasGraphics()
    this.refreshAnimationsList()
    this.realtimeOptions(this.graph.options3D.realtime)

    // MY HELPER
    if (false) {
      const chechId = 210
  
      let selectedMeshStructure = this.findMeshById(this.map.structure, chechId)
      let selectedMeshData = this.map.data[this.map.aid].find(mesh => mesh.id == chechId)

      console.log('selectedMeshStructure: ', selectedMeshStructure)
      console.log('selectedMeshData: ', selectedMeshData)      
    }

    let now = performance.now()

    console.log('loaded time: ', (now - this.startTime) / 1000);

    // DELETE GHOST MESH
    // this.map.data[0] = this.map.data[0].filter(mesh => mesh.id != 130)    
  }

  async buildTexturesList(obj) {
    let textData = []
    let html = `
    <div class="text-center py-2"><span class="textres-open-close-button">▶</span>TEXTURES</div>
    <div class="tree">`;

    function recurse(current, name, clone) {
      if (typeof current === 'object' && current !== null) {
        let keys = Object.keys(current);
        let isLeafLevel = keys.every(k => typeof current[k] !== 'object' || current[k] == null);

        if (isLeafLevel && keys.length > 0) {
          let firstKey = keys[0];
          let firstValue = current[firstKey];
          let animStyleClass = keys.length > 1 ? 'anim-style' : '';

          return `
          <div class="leaf">
            <img src="${firstValue}.png" alt="${firstKey}" data-texture-name="${name}" class="texture-minipic pic-pix ${animStyleClass}"/>
            <div class="fw-bold text-uppercase text-mini text-center">${firstKey}</div>
          </div>`;
        }

        let nestedHtml = '';
        for (let key of keys) {
          nestedHtml += recurse(current[key], key, clone);

          // ADD DATA TO FILE LOAD PART
          textData[key] = current[key]
        }

        return `
          <div class="texture-parent-name">
            <span class="toggle">&#9654;</span>
            <strong>${name}</strong>
            <div class="nested">
              ${nestedHtml}
            </div>
          </div>`;
      }
      return '';
    }

    for (const key in obj) {
      html += recurse(obj[key], key, this);
    }
    html += '</div>';
    $('#textures-list').html('').append(html)
    return textData;
  }

  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async animationPlay (type) {
    const animationIndex = this.mouse.selectedAnimationIndex

    const waitTime = 15

    switch(type) {
      case 'stop':
        if (animationIndex != null) {
          this.animationPlayState = false
          this.map.animationState = null
          // $(".frame-row").removeClass('bg-actual-frame')
          // $('#animation-play-button').html('►').removeClass('bg-stop')
        } else alert(`Not selected animation!`);
      break;
      case 'play':
        if (animationIndex != null) {
          if (!this.animationPlayState) {
            this.animationPlayState = true
            this.map.animationState = null
            
            this.mouse.selectedMeshId = null
            this.mouse.selectedMeshData = null
            
            $(".frame-row").removeClass('bg-actual-frame')
            $('#animation-play-button').html('■').addClass('bg-stop')
            this.animationPlay()
          } else console.log('Már megy !');
        } else alert(`Not selected animation!`);
      break;
      default:
        if (animationIndex != null) {
          if (this.animationPlayState) {
            const animationFrame = this.map.animations[animationIndex][1]

            for (let index = 0; index < animationFrame.length; index++) {

              if (!this.animationRepeatState && index == animationFrame.length - 1) continue; // REPEAT OR ONCE PLAY

              let nextIndex = index == animationFrame.length - 1 ? 0 : index + 1;

              const frame = parseInt(animationFrame[index][0])
              const nextFrame = parseInt(animationFrame[nextIndex][0])

              const segmentNumber = parseInt(animationFrame[index][1])
              // console.log('--- i: ' + index + ' ni: ' + nextIndex); console.log(frame, segmentNumber);

              $(".frame-row").removeClass('bg-actual-frame')
              $(`.frame-row[data-animation-frame-index='${index}']`).addClass('bg-actual-frame')

              let dataDifference = this.map.data[frame].filter(mesh => mesh.visible !== 0).map(mesh => ({
                id: mesh.id,
                tris: mesh.tris.map(tri => ({
                  id: tri.id,
                  p: tri.p.map(pt => ({ x: pt.x, y: pt.y, z: pt.z }))
                }))
              }));

              dataDifference = await this.calcInterpolated(dataDifference, this.map.data[nextFrame], segmentNumber)

              for (let s = 0; s<segmentNumber; s++) {
                // console.log(s)
                this.map.animationState = this.deepCopy(this.map.data[frame])

                if (s != 0) {
                  for (let row of this.map.animationState) {
                    if (!row || row.visible === 0) continue;
                    if (row?.tris) {
                      for (let tri of row.tris) {
                        let tri2 = dataDifference.flatMap(obj => obj.tris).find(triangle => triangle.id == tri.id)
                        if (tri2) {
                          for (let n = 0; n < 3; n++) {
                            tri.p[n].x = tri.p[n].x - (tri2.p[n].x * s)
                            tri.p[n].y = tri.p[n].y - (tri2.p[n].y * s)
                            tri.p[n].z = tri.p[n].z - (tri2.p[n].z * s)
                          }
                        }
                      }
                    }
                  }
                }
                await this.wait(waitTime)
                this.fullRefreshCanvasGraphics()
              }
            }
          }

          if (this.animationPlayState && this.animationRepeatState) {
            this.animationPlay()
          } else {
            this.animationPlayState = false
            this.map.animationState = null
            $(".frame-row").removeClass('bg-actual-frame')
            $('#animation-play-button').html('►').removeClass('bg-stop')
          }

        } else alert(`Not selected animation!`);
    }
  }

  async calcInterpolated(dataDifference, data2, segmentNumber) {
    for (let row of dataDifference) {
      if (!row || row.visible === 0) continue;
      if (row?.tris) {
        for (let tri of row.tris) {
          let tri2 = data2.flatMap(obj => obj.tris).find(triangle => triangle.id == tri.id)
          if (tri2) {
            for (let n = 0; n < 3; n++) {
              tri.p[n].x = (tri.p[n].x - tri2.p[n].x) / segmentNumber
              tri.p[n].y = (tri.p[n].y - tri2.p[n].y) / segmentNumber
              tri.p[n].z = (tri.p[n].z - tri2.p[n].z) / segmentNumber
            }
          }
        }
      }
    }
    return dataDifference;
  }

  getMaxId(obj) {
    let maxId = 0;
    for (const key in obj) {
      if (parseInt(obj[key].id) > maxId) {
        maxId = obj[key].id;
      }
    }
    return maxId;
  }

  isValidHex(hex) {
    return /^(#|0x)?[0-9A-Fa-f]{6}$/.test(hex);
  }

  getCloneMapData(clone) {
    let cloneMap = structuredClone(clone.map)

    if (clone.map.type == 'object') delete cloneMap.player;

    if (cloneMap.player) {
      cloneMap.player.z = cloneMap.player.z - 5 // compensation
      cloneMap.player.fYaw = -cloneMap.player.fYaw
    }

    const cloneViews = {}
    for (const key in clone.views) {
      const { canvas, ctx, ...rest } = clone.views[key]
      cloneViews[key] = structuredClone(rest)
    }

    cloneMap.editordata = {
      views: cloneViews,
      options: structuredClone(clone.options)
    }

    // if (cloneMap.lights && Array.isArray(cloneMap.lights) && cloneMap.lights.length == 0) delete cloneMap.lights;

    return cloneMap;
  }

  async loadTextures() {
    const response = await this.fetchData({ ajax: true, gettexturestructure: true })
    if (response?.structure) {      
      let textData = await this.buildTexturesList(response.structure)
      await this.text.multiTextureLoad(textData) // console.log(this.text.pic)
    } else throw('Textures didn\'t load.');
  }

  async textureFunction(mode) {
    let getdirs = this.makeDirStructure()
    if (this.textureDir.length == 2) {
      // load Textures
      const response = await this.fetchData({ ajax: true, getfiles: true, dirsstructure: getdirs })
      if (response?.files) this.fileListElementsMake(mode, response.files, false, true)

    } else {
      // load diresctorys
      const response = await this.fetchData({ ajax: true, getdirs: getdirs })
      if (response?.dirs) this.fileListElementsMake(mode, response.dirs, false, true)
    }
  }
  async loadNewBasicData(response, ext) {
    // COOMON DATA

    // EDITORDATA + OPTIONS LOAD
    if (response.editordata) {
      this.editorData = response.editordata;
      this.options = response.editordata.options
    }

    // MAPDATA
    this.map.data = this.deepCopy(response.data)
    const maxId = Math.max(...this.map.data[this.map.aid].map(obj => obj.id));
    Mesh.setInstanceCount(maxId)

    // MAP STRUCTURE
    this.map.structure = this.deepCopy(response.structure)

    // MAP PLAYER
    if (ext == 'mtuc' && response.player) {
      this.map.player = this.deepCopy(response.player)
    } else {
      this.map.player = {
        x: 0,
        y: 1,
        z: 5,
        fYaw: 0,
        fXaw: 0
      }
      this.graph.playerPos = this.map.player
      this.graph.vCamera.x = this.map.player.x
      this.graph.vCamera.y = this.map.player.y
      this.graph.vCamera.z = this.map.player.z
      this.graph.fYaw = this.map.player.fYaw
      this.graph.fXaw = this.map.player.fXaw
    }

    // EXT = MAP TYPE
    if (ext == 'mtuc') {
      // MAP ACTIONS
      this.map.actions = this.deepCopy(response.actions)
      if (this.map.actions && Array.isArray(this.map.actions)) {
        AnimAction.setInstanceCount(this.map.actions.length)
        // console.log('setInstanceCount: ', AnimAction.getInstanceCount())

        let maxEventId = 0
        for (let key in this.map.actions) {
          const action = this.map.actions[key]
          if (action.events && Array.isArray(action.events)) {
            for (const event of action.events) {
              if (event.id > maxEventId) maxEventId = event.id;
            }
          }
        }
        AnimAction.setEventIdCounter(maxEventId)
        // console.log('countEventsRow: ', AnimAction.getEventIdCounter())

        this.refreshActionSelect()
      } else this.map.actions = [];

      // MAP LIGHTS
      this.map.lights = this.deepCopy(response.lights)
      Light.setInstanceCount(this.getMaxId(this.map.lights))

      // MAP BEINGS
      this.map.beings = this.deepCopy(response.beings)
      Being.setInstanceCount(this.getMaxId(this.map.beings))

      // LOAD OBJECT MODEL IDS AND NAMES
      let response2 = await this.fetchData({ ajax: true, getobjects: true})
      if (response2.files) {
        let fileList = response2.files.filter(file => file.extension == 'otuc')
        fileList.filter(file => file.extension == 'otuc').forEach(file => {
          let exp = file.name.split('_')
          this.map.objects = this.map.objects ?? []
          this.map.objects.push({id: exp[0], name: exp[1], filename: file.name })
        });
      }

      // LOAD BEING OBJECT MODEL IDS AND NAMES
      let response3 = await this.fetchData({ ajax: true, getbeings: true})
      if (response3.files) {
        let options = ``;
        for(const file of response3.files) {
          let response4 = await this.fetchData({ ajax: true, load: true, filename: file.name, ext: file.extension, beingsdir:'_beings' });
          if (response4?.data && response4?.structure) {            
            this.beingsList[file.name] = {  
              'boundingbox': this.graph.getObjectBoundingBoxSize(response4.data[0]).size,
              'animations': response4.animations
            }            
          } 
          options += `<option value="${file.name}">${file.name.toUpperCase()}</option>`
        }
        $("select[name='new-being-selector']").html(options)
        this.refreshBeingsList()
      }
    }

    // EXT = OBJECT TYPE
    if (ext == 'otuc') {
      // LAYERS
      this.map.animations = this.deepCopy(response.animations)
      this.map.ratio = response.ratio ?? 1;
      this.map.eat = response.eat ?? 'false';
      this.map.eattype = response.eattype ?? '0';
      this.map.read = response.read ?? 'false';
      this.map.text = response.text ?? '';

      // IF HAVE LIGHT (LAMP)
      if (response.lights != null) {
        this.map.lights = this.deepCopy(response.lights)
        Light.setInstanceCount(this.getMaxId(this.map.lights))
      }

      this.refreshRatioInput(this.map.ratio)
      this.refreshEatInput(this.map.eat)
      this.refreshEattypeInput(this.map.eattype)
      this.refreshReadInput(this.map.read)
      this.refreshTextInput(this.map.text)
    }
  }

  async loadMapData() {
    // DEFAULT MAP
    let filename = 'cottage'; let ext = 'mtuc';
    
    $("#modal-ext").val(ext)
    this.mapVariableReset(ext)

    // OBJECT RATIO CONTAINER
    ext == 'mtuc'
    ? $("#object-options-container").hide()
    : $("#object-options-container").show()

    const response = await this.fetchData({ ajax: true, load: true, filename: filename, ext: ext })
    if (response?.data && response?.structure) {
      this.loadNewBasicData(response, ext)
      $("#filename").html(filename)
    }
  }

  async realtimeOptions(value) {
    // ON REALTIME
    if (value) {      
      if (this.refreshScreenInterval) {
        clearInterval(this.refreshScreenInterval)
      }
      this.refreshScreenInterval = setInterval(async () => {
        await this.refreshScreen()
      }, this.options.refreshTime)
    } else {
      // OFF REALTIME
      clearInterval(this.refreshScreenInterval)
      this.refreshScreenInterval = null
    }
  }

  optionElementMaker(data, value, first = null, filter = false) {
    let elements = first ? `<option value=''>${first}</option>` : '';
    if (data) {
      for (let row of data) {
        let selected = (row.id == value) ? 'selected' : '';
        let isTrue = filter ? filter.some(word => row.name.toLowerCase().includes(word.toLowerCase())) : true;
        if (isTrue) elements += `<option value="${row.id}" ${selected}>#${row.id}. | ${row.name}</option>`;
      }
    }
    return elements;
  }

  refreshLightsShowHideButton() {
    $(this).removeClass('eye-light-up eye-light-down')
    if (this.options.showAllLights) {
      $(this).addClass('eye-light-up')
      $("#light-list").removeClass('bg-gray-6')
    } else {
      $(this).addClass('eye-light-down')
      $("#light-list").addClass('bg-gray-6')
    }
    this.fullRefreshCanvasGraphics()
  }

  refreshBeingsShowHideButton() {
    $(this).removeClass('eye-being-up eye-being-down')
    if (this.options.showAllbeings) {
      $(this).addClass('eye-being-up')
      $("#being-list").removeClass('bg-gray-6')
    } else {
      $(this).addClass('eye-being-down')
      $("#being-list").addClass('bg-gray-6')
    }
    this.fullRefreshCanvasGraphics()
  }

  arrayElementMaker(elementName, animActionId, data, eventId = false) {
    let classModEventId = eventId ? '-event' : '';
    let elements = ''
    if (data && data.length > 0) {
      data.forEach(id => {
        let obj = this.map.objects.find(obj => obj.id == id)
        if (obj) {
          elements += `
          <div class="pos-relative">
              <div class="list-element inline-block mb-3" data-action-id="${animActionId}" data-object-id="${obj.id}">
                <span class="action-selected-box me-3 text-bold">#${obj.id}. | ${obj.name}</span>
              </div>
              <span class="delete${classModEventId}-arrayrow ms-3" data-element-name="${elementName}" data-action-id="${animActionId}" data-event-id="${eventId}" data-object-id="${obj.id}">⊗</span>
          </div>`;
        }
      });
    }
    return elements;
  }

  arrayElementEventMaker(elementName, animActionId, eventId, objects) {
    let arrayData = null
    switch (elementName) {
      case 'addobjects': arrayData = this.map.objects; break;
      case 'playsounds': arrayData = this.gamedata.sounds;  break;
    }
    if (!arrayData) return;

    let elements = ''
    if (objects && objects.length > 0) {
      objects.forEach(id => {
        let obj = arrayData.find(obj => obj.id == id)
        if (obj) {
          elements += `
          <div class="pos-relative">
              <div class="list-element inline-block mb-3" data-action-id="${animActionId}" data-event-id="${eventId}" data-object-id="${obj.id}">
                <span class="action-selected-box me-3 text-bold">#${obj.id}. | ${obj.name}</span>
              </div>
              <span class="delete-event-arrayrow ms-3" data-element-name="${elementName}" data-action-id="${animActionId}" data-event-id="${eventId}" data-object-id="${obj.id}">⊗</span>
          </div>`;
        }
      });
    }
    return elements;
  }

  arrayActionElementEventMaker(elementName, animActionId, eventId, moveactions) {
    let elements = ''

    // console.log(this.gamedata.movefx); console.log(this.map.data[this.map.aid]);

    if (moveactions && moveactions.length > 0) {
      moveactions.forEach(arrayData => {
        if (!Array.isArray(arrayData)) return;
        let meshData = this.map.data[this.map.aid].find(mesh => mesh.id == arrayData[0] && mesh.visible !== 0)
        let moveFx = this.gamedata.movefx.find(fx => fx.id == arrayData[1])

        // console.log(meshData); console.log(moveFx);

        if (meshData && moveFx) {
          elements += `
          <div class="pos-relative">
            <div class="list-element inline-block mb-3" data-action-id="${animActionId}" data-event-id="${eventId}" data-mesh-id="${meshData.id}" data-movefx-id="${moveFx.id}">
              <div class="action-selected-box me-3 text-bold">
                <span>#${meshData.id}. ${meshData.name}</span>
                <span class="mx-2" title="A Group amin végrehajtódik az esemény.">➞</span>
                <span>#${moveFx.id}. ${moveFx.name}</span>
              </div>
            </div>
            <span class="delete-movefx ms-3" data-element-name="${elementName}" data-action-id="${animActionId}" data-event-id="${eventId}" data-mesh-id="${meshData.id}" data-movefx-id="${moveFx.id}">⊗</span>
          </div>`;
        }
      });
    }
    return elements;
  }

  arrayActionElementEventMaker2(elementName, animActionId, eventId, moveactions) {
    let elements = ''
    if (moveactions && moveactions.length > 0) {
      moveactions.forEach(arrayData => {
        if (!Array.isArray(arrayData)) return;
        let light = this.map.lights.find(data => data.id == arrayData[0])
        let lightfx = this.gamedata.lightfx.find(fx => fx.id == arrayData[1])
        if (light && lightfx) {
          elements += `
          <div class="pos-relative">
            <div class="list-element inline-block mb-3" data-action-id="${animActionId}" data-event-id="${eventId}" data-light-id="${light.id}" data-lightfx-id="${lightfx.id}">
              <div class="action-selected-box me-3 text-bold">
                <span>#${light.id}. ${light.name}</span>
                <span class="mx-2" title="The Group where the event will be performed.">➞</span>
                <span>#${lightfx.id}. ${lightfx.name}</span>
              </div>
            </div>
            <span class="delete-lightfx ms-3" data-element-name="${elementName}" data-action-id="${animActionId}" data-event-id="${eventId}" data-light-id="${light.id}" data-lightfx-id="${lightfx.id}">⊗</span>
          </div>`;
        }
      });
    }
    return elements;
  }

  arrayActionElementEventMaker3(elementName, animActionId, eventId, moveactions) {
    let elements = ''
    if (moveactions && moveactions.length > 0) {
      moveactions.forEach(arrayData => {
        if (!Array.isArray(arrayData)) return;
        let being = this.map.beings.find(data => data.id == arrayData[0])
        let beingfx = this.gamedata.beingfx.find(fx => fx.id == arrayData[1])
        if (being && beingfx) {
          elements += `
          <div class="pos-relative">
            <div class="list-element inline-block mb-3" data-action-id="${animActionId}" data-event-id="${eventId}" data-being-id="${being.id}" data-beingfx-id="${beingfx.id}">
              <div class="action-selected-box me-3 text-bold">
                <span>#${being.id}. ${being.name}</span>
                <span class="mx-2" title="The Group where the event will be performed.">➞</span>
                <span>#${beingfx.id}. ${beingfx.name}</span>
              </div>
            </div>
            <span class="delete-beingfx ms-3" data-element-name="${elementName}" data-action-id="${animActionId}" data-event-id="${eventId}" data-being-id="${being.id}" data-beingfx-id="${beingfx.id}">⊗</span>
          </div>`;
        }
      });
    }
    return elements;
  }

  gameActionsElementMaker(animAction) {
    let elements =`
      <div class="animaction-container box-2-title" data-action-id="${animAction.id}">
        <div class="box-2-eye action-eye eye-switch" data-action-id="${animAction.id}">👁</div>
        <div class="box-2-move-up animaction-move" data-direction="-1" data-action-id="${animAction.id}">▲</div>
        <div class="box-2-move-down animaction-move" data-direction="1" data-action-id="${animAction.id}">▼</div>
        <div class="box-2-delete animaction-delete" data-action-id="${animAction.id}">✖</div>        
        <div class="container-head pb-3 pt-4 pb-4 box-2-bg">
          <span class="mx-3">Action Name:</span><input type="text" name="animaction-name" data-action-id="${animAction.id}" value="${animAction.name}" placeholder="Action Name ${animAction.id}" class="mx-3"> ID:<span class="ms-3 fw-bold">${animAction.id}.</span>
        </div>
        <div class="eye-container" data-action-id="${animAction.id}">
          <div class="top-label box-2-bg">Conditions</div>
          <div class="box-2 pt-3">
            <div class="d-flex justify-content-start align-items-center">
              <span title="The event is activated by clicking - or double-clicking - or not.">Click:</span>
              <select data-type="long" name="click" data-action-id="${animAction.id}" class="mx-3">
                ${this.optionElementMaker([{id:'auto', name:'auto'},{id:'autoonce', name:'auto once'},{id:'mousedown', name:'mousedown'},{id:'dblclick', name:'dblclick'}], animAction.conditions.click)}
              </select>
              <span title="The character must be at least this close for the event to activate.">Distance Near:</span>
              <input type="number" step="0.01" name="distance-near" value="${animAction.conditions.distance_near ? animAction.conditions.distance_near : '0.1'}" data-action-id="${animAction.id}" class="mx-3">
              <span title="The character must be at least this far away for the event to be activated.">Distance Far:</span>
              <input type="number" step="0.01" name="distance-far" value="${animAction.conditions.distance_far ? animAction.conditions.distance_far : '1'}" data-action-id="${animAction.id}" class="mx-3">
            </div>
            <div class="d-flex justify-content-start align-items-center">
              <div class='max-width-1'>
                <span class="width-130px" title="These items must be present for the event to activate.">Isset Objects:</span>
                <select data-type="long" name="issetobjects" data-action-id="${animAction.id}" class="mx-3">
                  ${this.optionElementMaker(this.map.objects, null, 'select object…')}
                </select>
                <button name="add-array" data-element-name="issetobjects" data-action-id="${animAction.id}" class="text-small" title="Add the selected new object.">ADD</button>
              </div>
              <div data-action-id="${animAction.id}" class="action-selected-box-container text-start list d-flex flex-wrap text-small mt-2 mb-2">
                ${this.arrayElementMaker('issetobjects', animAction.id, animAction.conditions.issetobjects)}
              </div>
            </div>
            <div class="d-flex justify-content-start align-items-center">
              <div class='w-50 pe-3'>
                <span title="The event text when the action is successful.">Success text:</span>
                <div class="text-start list d-flex flex-wrap text-small bg-red">
                  <textarea name="success-text" data-action-id="${animAction.id}" class="w-100">${animAction.conditions.success_text ? animAction.conditions.success_text : ''}</textarea>
                </div>
              </div>
              <div class='w-50'>
                <span title="The event text when the action is failed.">Failed text:</span>
                <div class="text-start list d-flex flex-wrap text-small bg-red">
                  <textarea name="failed-text" data-action-id="${animAction.id}" class="w-100">${animAction.conditions.failed_text ? animAction.conditions.failed_text : ''}</textarea>
                </div>
              </div>
            </div>
          </div>
          <div class="d-flex justify-content-between align-items-center box-3 mt-0 pt-3">
            <div class="top-label">Events</div>
            <div class="close-all-event button-form-2" title="Modify the seqence of list." data-action-id="${animAction.id}">⇳</div>
            <div class="add-event button-form-1" title="Add a new event." data-action-id="${animAction.id}">✚</div>
          </div>
          ${this.arrayEventsMaker(animAction)}
        </div>
      </div>`;
    return elements;
  }

  arrayEventsMaker(animAction) {
    let elements = '';
    animAction.events.forEach(event => {
      elements += this.arrayEventMaker(animAction, event)
    });
    return elements;
  }

  arrayEventMaker(animAction, event) {
    let elements = '';
    elements += `
    <div class="event-container box-3 pos-relative pt-0 border-brown-bottom pt-3" data-action-id="${animAction.id}" data-event-id="${event.id}">

      <div class="box-2-eye eye-switch" data-action-id="${animAction.id}" data-event-id="${event.id}">👁</div>
      <div class="box-2-move-up event-move" data-direction="-1" data-action-id="${animAction.id}" data-event-id="${event.id}">△</div>
      <div class="box-2-move-down event-move" data-direction="1" data-action-id="${animAction.id}" data-event-id="${event.id}">▽</div>
      <div class="box-2-delete event-delete" data-action-id="${animAction.id}" data-event-id="${event.id}">✖</div>

      <div class="mb-3">
        <span class="mx-3">Event Name:</span><input type="text" name="event-name" value="${event.name}" data-action-id="${animAction.id}" data-event-id="${event.id}" placeholder="Event Name ${event.id}" class="mx-3"> ID:<span class="ms-3 fw-bold">${event.id}.</span>
      </div>
      <div class="eye-container" data-action-id="${animAction.id}" data-event-id="${event.id}">
        <div class="d-flex justify-content-start align-items-center">
          <div class="d-flex justify-content-start align-items-center mt-1">
            <span title="Delay time for the event to start.">Timer:(ms)</span>
            <input type="number" step="0.01" name="timer" value="${event.timer}" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
          </div>
          <div class="d-flex justify-content-center align-items-center width-100px">
            <span title="Set event repetition.">Interval:</span><input type="checkbox" name="interval" ${event.interval[0] ? 'checked' : ''} data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-2">
          </div>
          <div class="d-flex justify-content-start align-items-center mt-0">
            <span title="How many times to repeat the event.">Interval Counter</span>
            <input type="number" step="1" name="interval-counter" value="${event.interval[1]}" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
          </div>
        </div>
        <div class="d-flex justify-content-start align-items-center mt-3">
          <div class="d-flex justify-content-start align-items-center w-100">
            <div class='max-width-1'>
              <span class="width-100px" title="These are the items the character will receive when the event is activated.">Add objects:</span>
              <select data-type="long" name="addobjects" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                ${this.optionElementMaker(this.map.objects, null, 'select object…')}
              </select>
              <button name="add-event-object" data-element-name="addobjects" data-action-id="${animAction.id}" data-event-id="${event.id}" class="text-small" title="Add the selected new object.">ADD</button>
            </div>
            <div class="action-event-selected-box-container text-start list d-flex flex-wrap text-small" data-action-id="${animAction.id}" data-event-id="${event.id}" data-element-name="addobjects">
              ${this.arrayElementEventMaker('addobjects', animAction.id, event.id, event.addobjects)}
            </div>
          </div>
        </div>
        <div class="d-flex justify-content-start align-items-center mt-3">
          <div class="d-flex justify-content-start align-items-center w-100">
            <div class='max-width-1'>
              <span class="width-100px" title="These are the items the character will receive when the event is activated.">Add sound:</span>
              <select data-type="long" name="playsounds" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                ${this.optionElementMaker(this.gamedata.sounds, null, 'select sound…')}
              </select>
              <button name="add-event-object" data-element-name="playsounds" data-action-id="${animAction.id}" data-event-id="${event.id}" class="text-small" title="Add the selected new object.">ADD</button>
            </div>
            <div class="action-event-selected-box-container text-start list d-flex flex-wrap text-small" data-action-id="${animAction.id}" data-event-id="${event.id}" data-element-name="playsounds">
              ${this.arrayElementEventMaker('playsounds', animAction.id, event.id, event.playsounds)}
            </div>
          </div>
        </div>
        <div class="d-flex justify-content-start align-items-center mt-3">
          <div class="d-flex justify-content-start align-items-center max-width-3">
            <div class='max-width-4'>
              <div class='d-inline-block pe-1 text-center'>
                <span class="d-inline-block width-100px" title="Select Mesh.">Mesh:</span>
                <select data-type="long" name="moveactions-mash" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.map.data[this.map.aid], null, 'select Mesh…', ["panel", "act"])}
                </select>
              </div>
              <div class='d-inline-block ps-1 mt-2 text-center'>
                <span class="d-inline-block width-100px" title="Select Fx.">MoveFx:</span>
                <select data-type="long" name="moveactions-movefx" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.gamedata.movefx, null, 'select MoveFx…')}
                </select>
              </div>
            </div>
            <div class="w-40">
              <button name="add-movefx" data-element-name="moveactions" data-action-id="${animAction.id}" data-event-id="${event.id}" class="text-small" title="Add selected motion event.">ADD</button>
            </div>
            <div class="action-event-selected-box-container text-start list d-flex flex-wrap text-small" data-action-id="${animAction.id}" data-event-id="${event.id}" data-element-name="moveactions">
              ${this.arrayActionElementEventMaker('moveactions', animAction.id, event.id, event.moveactions)}
            </div>
          </div>
        </div>
        <div class="d-flex justify-content-start align-items-center mt-3">
          <div class="d-flex justify-content-start align-items-center max-width-3">
            <div class='max-width-4'>
              <div class='d-inline-block pe-1 text-center'>
                <span class="d-inline-block width-100px" title="Select Light.">Light:</span>
                <select data-type="long" name="light-id" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.map.lights, null, 'select Light…')}
                </select>
              </div>
              <div class='d-inline-block ps-1 mt-2 text-center'>
                <span class="d-inline-block width-100px" title="Select Fx.">LightFx:</span>
                <select data-type="long" name="light-fx" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.gamedata.lightfx, null, 'select LightFx…')}
                </select>
              </div>
            </div>
            <div class="w-40">
              <button name="add-lightfx" data-element-name="lightfx" data-action-id="${animAction.id}" data-event-id="${event.id}" class="text-small" title="Add selected light fx.">ADD</button>
            </div>
            <div class="action-event-selected-box-container text-start list d-flex flex-wrap text-small" data-action-id="${animAction.id}" data-event-id="${event.id}" data-element-name="lightfx">
              ${this.arrayActionElementEventMaker2('lightfx', animAction.id, event.id, event.lightfx)}
            </div>
          </div>
        </div>

        <div class="d-flex justify-content-start align-items-center mt-3">
          <div class="d-flex justify-content-start align-items-center max-width-3">
            <div class='max-width-4'>
              <div class='d-inline-block pe-1 text-center'>
                <span class="d-inline-block width-100px" title="Select Light.">Being:</span>
                <select data-type="long" name="being-id" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.map.beings, null, 'select Being…')}
                </select>
              </div>
              <div class='d-inline-block ps-1 mt-2 text-center'>
                <span class="d-inline-block width-100px" title="Select Fx.">BeingFx:</span>
                <select data-type="long" name="being-fx" data-action-id="${animAction.id}" data-event-id="${event.id}" class="mx-3">
                  ${this.optionElementMaker(this.gamedata.beingfx, null, 'select BeingFx…')}
                </select>
              </div>
            </div>
            <div class="w-40">
              <button name="add-beingfx" data-element-name="beingfx" data-action-id="${animAction.id}" data-event-id="${event.id}" class="text-small" title="Add selected being fx.">ADD</button>
            </div>
            <div class="action-event-selected-box-container text-start list d-flex flex-wrap text-small" data-action-id="${animAction.id}" data-event-id="${event.id}" data-element-name="beingfx">
              ${this.arrayActionElementEventMaker3('beingfx', animAction.id, event.id, event.beingfx)}
            </div>
          </div>
        </div>

      </div>
    </div>`;
    return elements;
  }

  gameActionsListMaker() {
    let elements = `
    <div id="modal-add-action" title="Add new action.">✚</div>
    <div id="modal-close-all-action" title="Close all action details.">⇳</div>
    <div id="gameaction-container">`

    this.map.actions.forEach(animAction => {
      if (parseInt(AnimAction.getEventIdCounter()) < parseInt(animAction.id)) {        
        AnimAction.setEventIdCounter(parseInt(animAction.id))
        console.log('UJ: ', AnimAction.getEventIdCounter())
      }

      elements += this.gameActionsElementMaker(animAction)
    });

    elements += `</div>`

    $("#modal-message").html(elements).show()
  }

  // OBJECT OPERATIONS
  deepCopy(data) {
    if (Array.isArray(data)) {
      return data.map(item => this.deepCopy(item));
    }
    if (data !== null && typeof data == 'object') {
      let copy = {};
      for (let key in data) {
        if (data.hasOwnProperty(key)) {
          copy[key] = this.deepCopy(data[key])
        }
      }
      return copy;
    }
    return data;
  }

  getStructureRecursive(structure, idMapping) {
    return structure.map(node => {
      const newNode = {
        ...node,
        id: idMapping[node.id],
        child: node.child && node.child.length > 0
          ? this.getStructureRecursive(node.child, idMapping)
          : []
      };
      return newNode;
    });
  }

  recursiveColorChange(mapDataSelected, lineColor) {
    mapDataSelected.lineColor = lineColor
    const thisStructure = this.findMeshById(this.map.structure, mapDataSelected.id)
    if (thisStructure.child) {
      thisStructure.child.forEach(mesh => {
        let mapDataSelected = this.map.data[this.map.aid].find(element => element.id == mesh.id)
        this.recursiveColorChange(mapDataSelected, lineColor)
      });
    }
  }

  recursiveVisibleChange(thisMeshElementStructure, visibleValue) {
    thisMeshElementStructure.visible = visibleValue

    const menuElement = $('#object-list').find(`li[data-id='${thisMeshElementStructure.id}']`).find('span.menu-icon.eye')
    menuElement.removeClass('eye-up eye-down')

    visibleValue ? menuElement.addClass('eye-up') : menuElement.addClass('eye-down');

    // RECURSIVE
    if (thisMeshElementStructure.child && thisMeshElementStructure.child.length > 0) {
      thisMeshElementStructure.child.forEach(elementStructure => {
        this.recursiveVisibleChange(elementStructure, visibleValue)
      });
    }
  }

  async recursiveVisibleChangeClosest(thisMeshElementStructure) {
    thisMeshElementStructure.visible = 1
    thisMeshElementStructure.status = 1

    const menuElement = $('#object-list').find(`li[data-id='${thisMeshElementStructure.id}']`).find('span.menu-icon.eye')
    menuElement.removeClass('eye-up eye-down').addClass('eye-up')

    // RECURSIVE
    let thisSelectedMeshData = this.map.data[this.map.aid].find(mesh => mesh.id === thisMeshElementStructure.id)
    if (thisSelectedMeshData.parent_id != null) {
      let sendMeshStructure = this.findMeshById(this.map.structure, thisSelectedMeshData.parent_id)     
      if (sendMeshStructure) this.recursiveVisibleChangeClosest(sendMeshStructure);
    }
  }

  cloneStructure(originalNode, newParentId = null) {
    const newId = Mesh.getInstanceCount() + 1
    Mesh.setInstanceCount(newId)
  
    // Mesh data copy and add new id
    const meshData = this.map.data[this.map.aid].find(m => m.id == originalNode.id)
    const meshCopy = this.deepCopy(meshData)
    meshCopy.id = newId
    meshCopy.parent_id = newParentId
    this.clipboardMemory.meshs.push(meshCopy)
    localStorage.setItem('clipboardMemory',  JSON.stringify(this.clipboardMemory))

    // structure copy
    const structureCopy = {
      ...this.deepCopy(originalNode),
      id: newId,
      child: []
    }

    if (Array.isArray(originalNode.child)) {
      for (let child of originalNode.child) {
        const newChild = this.cloneStructure(child, newId)
        structureCopy.child.push(newChild)
      }
    }
  
    return structureCopy
  }

  resetModePoint() {
    this.mouse.modePoint = null;
    $(`.0-class`).removeClass('point-border'); $(`.1-class`).removeClass('point-border'); $(`.2-class`).removeClass('point-border');
  }

  findMeshById(data, meshId) {
    if (!Array.isArray(data)) return null;

    for (let mesh of data) {
      if (!mesh || typeof mesh !== "object") continue;
  
      if (mesh.id == meshId) {
        return mesh;
      }
      // find child
      if (mesh.child && mesh.child.length > 0) {
        let found = this.findMeshById(mesh.child, meshId);
        if (found) {
          return found;
        }
      }
    }
    return null;
  }

  findMeshParent(data, meshId) {
    if (!Array.isArray(data)) return null;

    for (let mesh of data) {
        if (!mesh || typeof mesh != "object" || !Array.isArray(mesh.child)) continue;

        if (mesh.child.some(child => child.id == meshId)) {
            return mesh; // Ez a szülő elem
        }

        let foundParent = this.findMeshParent(mesh.child, meshId);
        if (foundParent) {
            return foundParent;
        }
    }
    return null;
  }

  getAllMeshTreeIds(data, ids = []) {      
    if (data?.id) ids.push(data.id);
    if (data?.child && Array.isArray(data.child) && data.child.length > 0) for (let row of data.child) this.getAllMeshTreeIds(row, ids);

    return ids;
  }

  deleteMeshParent(parent, id) {
    if (!parent || !Array.isArray(parent)) return;

    for (let i = 0; i < parent.length; i++) {
      if (parent[i].id == id) {        
        // DELETE
        parent.splice(i, 1)
        // continue;
      }

      if (parent[i]?.child && parent[i].child.length > 0) {        
        this.deleteMeshParent(parent[i].child, id)
      }
    }
  }

  findMeshBrothers(data, meshId) {
    // If null level
    let parentId = this.map.data[this.map.aid].find(element => element.id == meshId).parent_id
    if (!parentId) {      
      let returnData = []
      for (let mesh of data) {
        returnData.push(parseInt(mesh.id))
      }
      return returnData;
    }
    // if have child
    for (let mesh of data) {
      if (mesh.child) {
        let found = mesh.child.find(child => child.id == meshId);
        if (found) {
          let returnData = []
          for (let meshList of mesh.child) {
            returnData.push(parseInt(meshList.id))
          }
          return returnData;
        }
        // find child
        let deeperSearch = this.findMeshBrothers(mesh.child, meshId);
        if (deeperSearch) {
            return deeperSearch;
        }
      }
    }
    return null;
  }

  getMapNextOrPrevId(id, brotherIds, type) {
    let returnData = null
    id = parseInt(id)
    const index = brotherIds.indexOf(id)
    if (index !== -1) {
      if (type == 'prev') {
        returnData = index > 0 ? brotherIds[index - 1] : null;
      } else if (type == 'next') {
        returnData = index < brotherIds.length - 1 ? brotherIds[index + 1] : null;
      }
    }
    return returnData;
  }

  makeVisibleData() {
    let visibleData = {}
    Object.values(this.map.data[0]).forEach(row => {
      visibleData[row.id] = {name: row.name, visible: true}
    });
    return visibleData;
  }

  triggerVisible(index) {
    for(const [id, value] of Object.entries(this.map.animations[index][2])) {
      const eyeElement = $('#object-list').find(`li[data-id='${id}']`).find('span.menu-icon.eye')

      if (value.visible && eyeElement.hasClass('eye-down') || !value.visible && eyeElement.hasClass('eye-up')) eyeElement.trigger('click');
    }
  }

  deleteLocketBrothers(triId) {
    let selectedObject = this.map.data[this.map.aid].find(obj => obj.tris.some(triangle => triangle.id == triId));
    let selectedTriangle = selectedObject ? selectedObject.tris.find(triangle => triangle.id == triId) : null;
    if (selectedTriangle) {
      let locketId = (selectedTriangle?.locket) ? selectedTriangle.locket : false;
      if (locketId) {
        let locketTriangle = selectedObject.tris.find(triangle => triangle.id == locketId)
        if (locketTriangle) {
          if (selectedTriangle.locket) delete selectedTriangle.locket;
          if (locketTriangle.locket) delete locketTriangle.locket;
  
          if (this.mouse?.selectedLock) this.mouse.selectedLock = null;
        }
      }
    }
  }
  // ---

  saveMapMemory(mode) {
    if (mode == 'init') {
      $(".menu-text-border.menu-back").on('click', () => {
        this.saveMapMemory('back')
      });
    } else if (mode == 'save') {
      this.mapMemory.unshift(JSON.parse(JSON.stringify(this.map)))
      if (this.mapMemory.length > 30) this.mapMemory.splice(30);
    } else if (mode == 'back') {
      if (this.mapMemory.length > 0) {
        this.mouse.selectedTri = null; this.mouse.selectedLock = null;

        this.map = null
        this.map = JSON.parse(JSON.stringify(this.mapMemory[0]))
        this.graph.map = this.map

        this.mapMemory.shift()

        this.refreshObjectList()
        this.fullRefreshCanvasGraphics()
      } else {
        alert(`you can't go back`)
      }
    }

    // Button design
    this.backButtonDesign()
  }

  backButtonDesign() {
    $(".menu-text-border.menu-back").removeClass('menu-back-isset menu-back-empty');
    if (this.mapMemory.length > 0) $(".menu-text-border.menu-back").addClass('menu-back-isset');
    else $(".menu-text-border.menu-back").addClass('menu-back-empty');
  }

  getClipboardMemory() {
    const storage = localStorage.getItem('clipboardMemory')
    this.clipboardMemory = storage == null || storage === "undefined" ? { tris: [], meshs: [] } : JSON.parse(storage);
  }

  refreshClipboard() {    
    function isEmptyStructure(obj) {
      return Object.values(obj).every(
        (value) => Array.isArray(value) && value.length == 0
      );
    }

    function drawList(clipboardMemory, variable, title) {
      if (clipboardMemory[variable].length > 0) {
        let list = `<span class="underline"><strong>${title}</strong></span>`
        list += `<ul class="p-0 m-0 no-list-style">`
        clipboardMemory[variable].forEach(obj => {
          list += `<li style="margin-left:10px;" data-id="${obj.id}">${obj.name}</li>`
        });
        list += "</ul>"
        $("#clipboard-content").append(list)
      }
    }

    // start
    $("#clipboard-content").html('')
    this.getClipboardMemory()
    if (!isEmptyStructure(this.clipboardMemory)) {      
      drawList(this.clipboardMemory, 'tris', 'Triangles:')
      drawList(this.clipboardMemory, 'meshs', 'Meshs:')
      $("#clipboard-container").show()
    } else {
      $("#clipboard-container").hide()
    }
  }

  refreshLightsList() {
    $('#light-list').html('');
    if (this.map.lights && Array.isArray(this.map.lights) && this.map.lights.length > 0) {
      let element = `<ul>`;
      this.map.lights.forEach(light => {
        let eyeIcon = light.visible ? 'eye-light-up' : 'eye-light-down';
        element += `
        <li data-light-id="${light.id}" class="light-element">
          <span class="light-name">${light.name}</span>
          <span data-light-id="${light.id}" class="menu-icon menu-icon-pos-1 delete-light" title="Delete light"></span>
          <span data-light-id="${light.id}" class="menu-icon menu-icon-pos-2 duplicate-light title="Duplicated light"></span>
          <span data-light-id="${light.id}" class="menu-icon menu-icon-pos-3 light-move light-up" data-type="-1" title="Move up-brother"></span>
          <span data-light-id="${light.id}" class="menu-icon menu-icon-pos-4 light-move light-down" data-type="1" title="Move down-brother"></span>
          <span data-light-id="${light.id}" class="menu-icon menu-icon-pos-5 eye-light ${eyeIcon}" title="Show / Hide light in editor"></span>
        </li>`
      })
      element += `</ul>`;
      $('#light-list').html(element)
    }
  }

  refreshBeingsList() {
    $('#being-list').html('');
    if (this.map.beings && Array.isArray(this.map.beings) && this.map.beings.length > 0) {
      let element = `<ul>`;
      this.map.beings.forEach(being => {    
        let eyeIcon = being.visible ? 'eye-being-up' : 'eye-being-down';
        element += `
        <li data-being-id="${being.id}" class="being-element">
          <span class="being-name">${being.name}</span>
          <span data-being-id="${being.id}" class="menu-icon menu-icon-pos-1 delete-being" title="Delete being"></span>
          <span data-being-id="${being.id}" class="menu-icon menu-icon-pos-2 duplicate-being title="Duplicated being"></span>
          <span data-being-id="${being.id}" class="menu-icon menu-icon-pos-3 being-move being-up" data-type="-1" title="Move up-brother"></span>
          <span data-being-id="${being.id}" class="menu-icon menu-icon-pos-4 being-move being-down" data-type="1" title="Move down-brother"></span>
          <span data-being-id="${being.id}" class="menu-icon menu-icon-pos-5 eye-being ${eyeIcon}" title="Show / Hide being in editor"></span>
        </li>`
      })
      element += `</ul>`;
      $('#being-list').html(element)
    }
  }

  refreshObjectList() {
    $("#selected-mesh-text").val('')
    $('#object-list').html('')
    if (this.map.data[this.map.aid] && this.map.structure) {
      if (this.map.structure.length > 0) {
        this.refreshClipboard()
        // LIST OBJECTS
        let element = `<ul>`;
        this.map.structure.forEach(item => {
          element += this.recursiveMenu(item)
        })
        element += `</ul>`;
        $('#object-list').html(element)
        if (this.mouse.selectedMeshId) this.selectedMeshClassChange(this.mouse.selectedMeshId);      
      }
    }
    this.triangleContainerShowOptions()
    this.refreshLightListOff()
    this.refreshActionSelect()
  }

  refreshRatioInput(ratio) {
    $('#object-ratio').val(Number(ratio));
  }

  refreshEatInput(eat) {
    $('#object-eat').val(eat);
  }

  refreshEattypeInput(eattype) {    
    $('#object-eattype').val(eattype);
  }

  refreshReadInput(read) {
    $('#object-read').val(read);
  }

  refreshTextInput(text) {
    $('#object-text').val(text);
  }

  refreshAnimationsList() {    
    if (this.map.animations && typeof this.map.animations == 'object') {
      // animations-list
      $('#animations-list').html('');  
      let elements = ``;
      for (let index = 0; index < this.map.animations.length; index++) {
        const animation = this.map.animations[index]
        const selected = this.mouse.selectedAnimationIndex == index ? 'list-animation-selected' : null;
        elements += `<div class="ps-2 ${selected}"><span class="select-animation" data-animation-index="${index}">${animation[0]}</span> <span class="delete-animation menu-icon menu-icon-pos-0" data-animation-index="${index}" title="Delete animation."></span></div>`;
      }
      $('#animations-list').html(elements)

      // animations-frames-list
      $('#animations-frames-list').html('')
      if (this.mouse.selectedAnimationIndex != null) {
        $('#animations-frames').show()
        const selectedAnimation = this.map.animations[this.mouse.selectedAnimationIndex]        
        if (selectedAnimation && Object.keys(selectedAnimation[1]).length > 0) {
          let elements2 = ``;
          selectedAnimation[1].forEach((row, index) => {
            elements2 += `
            <div class="frame-row d-block pos-relative ms-2" data-animation-frame-index="${index}" data-aid="${row[0]}">
              <span class="text-small">${index}. [${row[0]}. frame, ${row[1]} segment]</span>
              <span class="delete-animation-frame menu-icon menu-icon-pos-0" data-animation-frame-index="${index}" title="Delete animation frame."></span>
              <span class="up-animation-frame menu-icon menu-icon-pos-2" data-animation-frame-index="${index}" data-way="-1" title="Move up animation frame."></span>
              <span class="down-animation-frame menu-icon menu-icon-pos-4" data-animation-frame-index="${index}" data-way="1" title="Move down animation frame."></span>
            </div>`;
          });
          $('#animations-frames-list').html(elements2)
        }
      } else $('#animations-frames').hide()
    }
  }

  refreshActionSelect() {
    if (this.map.actions && Array.isArray(this.map.actions)) {
      $("select[name='actions-selector']").html('')
      let elements = ``;
      this.map.actions.forEach(action => {
        elements += `<option value="${action.id}">${action.name}</option>`
      });
      $("select[name='actions-selector']").append(elements)
    }
  }

  refreshFrameSelect() {
    if (this.map.data && Array.isArray(this.map.data)) {
      this.map.animationState = null

      $("select[name='frames']").html('')
      let elements = ``;
      for(let n=0; n<this.map.data.length; n++) {
        let selected = n == this.map.aid ? 'selected' : null;
        elements += `<option value="${n}" ${selected}>[${n}]</option>`
      }
      $("select[name='frames']").append(elements)

      $("select[name='animations-select-frame']").html('')
      elements = ``;
      for(let n=0; n<this.map.data.length; n++) {
        elements += `<option value="${n}">[${n}]</option>`
      }
      $("select[name='animations-select-frame']").append(elements)

      this.fullRefreshCanvasGraphics()
    }
  }

  refreshLightListOff() {
    if (!this.mouse.selectedLightId) {
      $("input[name='selected-light-name']").val('');
      $("input[name='light-p-X']").val(''); $("input[name='light-p-Y']").val(''); $("input[name='light-p-Z']").val('');
      $("input[name='light-color']").val(''); $("input[name='light-intensity']").val(''); $("input[name='light-distance']").val('');
      $("select[name='light-type']").val('');
      $("select[name='light-edit-color']").prop("selectedIndex", 0);
      $("select[name='light-active']").prop("selectedIndex", 0);

      $('#light-list ul li').each(function () {
        $(this).removeClass('list-light-selected')
      });

      $('#selected-light-container').hide()
    }
  }

  refreshBeingListOff() {
    if (!this.mouse.selectedBeingId) {
      $("input[name='selected-being-name']").val('');
      $("input[name='being-p-X']").val(''); $("input[name='being-p-Y']").val(''); $("input[name='being-p-Z']").val('');
      $("select[name='being-edit-color']").prop("selectedIndex", 0);
      $("select[name='being-gravity']").prop("selectedIndex", 0);
      $("select[name='being-active']").prop("selectedIndex", 0);

      $("select[name='ap-active']").prop("selectedIndex", 0);
      $("select[name='ap-name']").prop("selectedIndex", 0);

      $("input[name='being-angle']").val(''); $("input[name='being-ratio']").val(''); $("select[name='being-speed']").val('');
      $("select[name='being-energy']").val(''); $("select[name='being-damage']").val('');

      $('#being-list ul li').each(function () {
        $(this).removeClass('list-being-selected')
      });

      $('#selected-being-container').hide()
    }
  }

  triangleContainerShowOptions() {
    // TRIANGLE CONTAINER TEXTURE
    (this.mouse?.selectedTri && typeof this.mouse.selectedTri == "object" && Object.keys(this.mouse.selectedTri).length > 0)
    ? $("#selected-texture-container").show()
    : $("#selected-texture-container").hide();
  }

  recursiveMenu(item) {
    const meshData = this.map.data[this.map.aid].find(element => element.id == item.id)
    if (meshData) {
      let itemData = this.findMeshById(this.map.structure, meshData.id)
      // OPEN CLOSE MENU LIST ELEMENT
      let showMesh
      if (meshData.parent_id != null) {
        let parentData = this.findMeshById(this.map.structure, meshData.parent_id)
        if (parentData) {
          showMesh = Number(parentData.status) ? 'block' : 'none';
        } else {
          showMesh = 'block'; // ha nincs parent, akkor jelenjen meg
        }
      } else {
        // FIRST ELEMENT
        showMesh = 'block';
      }

      // EYE VISIBLE
      let classTriangle = itemData.status ? 'triangle-up' : 'triangle-down';
      let classEye = itemData.visible ? 'eye-up' : 'eye-down';

      let element = `<ul style="display:${showMesh};">`;
      element += `
      <li data-id="${item.id}" class="mesh-name">
        <span>${meshData.name}</span>
        <span class="menu-icon triangle ${classTriangle} p-0 m-0" title="Open/Close group triangles"></span>
        <span class="menu-icon eye ${classEye}" title="Visible or hide group"></span>`
        if (this.map.aid == 0) {
          $("#object-add-new").show()
          element += `<span class="menu-icon menu-icon-pos-1 plus" title="Add group"></span>
          <span class="menu-icon menu-icon-pos-2 duplicate" title="Duplicaded group"></span>
          <span class="menu-icon menu-icon-pos-4 down" data-type="next" title="Move down-brother"></span>
          <span class="menu-icon menu-icon-pos-3 up" data-type="prev" title="Move up-brother"></span>
          <span class="menu-icon menu-icon-pos-5 back" title="Move back-parent"></span>
          <span class="menu-icon menu-icon-pos-6 back-blend-in" title="Blend in to parent"></span>
          <span class="menu-icon menu-icon-pos-7 clipboard" title="Cut group to clipboard"></span>
          <span class="menu-icon menu-icon-pos-8 clipboard-copy" title="Copy group to clipboard"></span>
          <span class="menu-icon menu-icon-pos-9 delete-group" title="Delete group"></span>`;
        } else {
          $("#object-add-new").hide()
        }
        element +=`
      </li>`;

      if (Array.isArray(meshData.tris) && meshData.tris.length > 0) {
        let show = Number(item.status) ? 'block' : 'none'; 
        element += `<ul data-parent-id="${item.id}" style="display:${show};">`;
        meshData.tris.forEach(tri => {
          element += `<li data-id="${tri.id}" class="tri-list">${tri.name}</li>`;
        });
        element += `</ul>`;
      }

      if (Array.isArray(item.child) && item.child.length > 0) {
        item.child.forEach(child => {
          element += this.recursiveMenu(child)
        });
      }

      element += `</ul>`;
      return element;
    }
  }

  getMousePosition(clone, event, rect, name) {
    let startX = Math.floor(event.clientX - rect.left)    // Egér kezdő X
    let startY = Math.floor(event.clientY - rect.top)     // Egér kezdő Y

    let invertX = rect.width - startX; let invertY = rect.height - startY;
    let plusMouseX = invertX - clone.views[name].posX; let plusMouseY = invertY - clone.views[name].posY;

    // old
    // let valueX = Math.round(plusMouseX / clone.views[name].ratio)
    // let valueY = Math.round(plusMouseY / clone.views[name].ratio)

    let valueX = Math.round((plusMouseX / clone.views[name].ratio) * clone.views[name].frequent) / clone.views[name].frequent
    let valueY = Math.round((plusMouseY / clone.views[name].ratio) * clone.views[name].frequent) / clone.views[name].frequent

    return {sx: startX, sy: startY, ix:invertX, iy:invertY, vx: valueX, vy: valueY}
  }

  refreshPlayerPos(type) {
    // REDRESH HTML INPUTS
    if (this.graph.playerPos && type == 'refresh') {
      // console.log(this.graph.playerPos.x, this.graph.playerPos.y, this.graph.playerPos.z, this.graph.playerPos.fYaw, this.graph.playerPos.fXaw)
      $("#menu-top input[name='player-x']").val(this.graph.playerPos.x)
      $("#menu-top input[name='player-y']").val(this.graph.playerPos.y)
      $("#menu-top input[name='player-z']").val(this.graph.playerPos.z)
      $("#menu-top input[name='player-fYaw']").val(this.graph.playerPos.fYaw.toFixed(2))
      $("#menu-top input[name='player-fXaw']").val(this.graph.playerPos.fXaw.toFixed(2))
    }

    // REFRESH MAP PLAYER DATA
    if (this.graph.playerPos && type == 'modify') {
      this.graph.playerPos.x = parseFloat($("#menu-top input[name='player-x']").val())
      this.graph.playerPos.y = parseFloat($("#menu-top input[name='player-y']").val())
      this.graph.playerPos.z = parseFloat($("#menu-top input[name='player-z']").val())
      this.graph.playerPos.fYaw = parseFloat($("#menu-top input[name='player-fYaw']").val())
      this.graph.playerPos.fXaw = parseFloat($("#menu-top input[name='player-fXaw']").val())

      $('#goto-player-position').click()
    }
  }

  refresViewSize() {
    var clone = this
    // all hide
    $('#container-screens > .view-segment').show()
    // show selected view
    $(".view-buttons").each(function() {
      let name = $(this).attr('name')
      let value = $(this).val()
      value = (value == 'false') ? false : true;

      if (value) {
        let newWidth = Math.floor($('#container-screens').width())
        let newHeight = Math.floor($(window).height() - $(`#menu-top`).height()) - 8

        // all hide
        $('#container-screens > .view-segment').hide()
        // selected resize and show
        $(`#container-screens > canvas[id='${name}']`).width(newWidth)
        $(`#container-screens > canvas[id='${name}']`).height(newHeight)
        $(`#container-screens > canvas[id='${name}']`).show()

        if (name == 'screen-canvas') {
          // console.log(newWidth, newHeight)
        } else if (name == 'XYview-canvas' || name == 'XZview-canvas' || name == 'ZYview-canvas') {
          clone.views[name].canvas.width = newWidth
          clone.views[name].canvas.height = newHeight
        }

      } else {
        let newWidth = Math.floor($('#container-screens').width() / 2)
        let newHeight = Math.floor(($(window).height() - $(`#menu-top`).height()) / 2) - 8

        $(`#container-screens > canvas[id='${name}']`).width(newWidth)
        $(`#container-screens > canvas[id='${name}']`).height(newHeight)

        if (name == 'XYview-canvas' || name == 'XZview-canvas' || name == 'ZYview-canvas') {
          clone.views[name].canvas.width = newWidth
          clone.views[name].canvas.height = newHeight
        }
      }
    });
  }

  resetMouseAddTri() {
    let rU = this.textureRatioU
    let rV = this.textureRatioV

    this.mouse.addTri = {
      mode: false,
      count: 0,
      cords: [{x:0, y:0, z:0}, {x:0, y:0, z:0}, {x:0, y:0, z:0}],
      texture1: [{u:0, v:rV}, {u:0, v:0}, {u:rU, v:0}],
      texture2: [{u:0, v:rV}, {u:rU, v:0}, {u:rU, v:rV}],
      light: 1,
    }
    // HELP
    // new Triangle(new Vec3D(1, 0, 0, 1), new Vec3D(1, 1, 0, 1), new Vec3D(1, 1, 1, 1), new Vec2D(0, 1, 1), new Vec2D(0, 0, 1), new Vec2D(1, 0, 1)),
    // new Triangle(new Vec3D(1, 0, 0, 1), new Vec3D(1, 1, 1, 1), new Vec3D(1, 0, 1, 1), new Vec2D(0, 1, 1), new Vec2D(1, 0, 1), new Vec2D(1, 1, 1)),
    $('#add-new-tri').removeClass('green2')
  }

  resetMouseAddRec() {
    let rU = this.textureRatioU
    let rV = this.textureRatioV

    this.mouse.addRec = {
      mode: false,
      count: 0,
      cords: [{x:0, y:0, z:0}, {x:0, y:0, z:0}],
      texture1: [{u:0, v:rV}, {u:0, v:0}, {u:rU, v:0}],
      texture2: [{u:0, v:rV}, {u:rU, v:0}, {u:rU, v:rV}],
      light: 1,
    }
    $('#add-new-rec').removeClass('green2')
  }

  modalActionButtonText(mode, isTextures) {
    let buttonText;
    switch (mode) {
      case 'load':
        buttonText = 'Load';
        break;
      case 'save':
        buttonText = 'Save';
        break;
      case 'gameactions':
        buttonText = 'Save Actions';
        break;
      case 'import':
        buttonText = 'Import';
        break;
      case 'textures':
        if (isTextures && this.textureDir.length == 2) {
          buttonText = 'Upload file';
        } else {
          buttonText = $("#modal-content").find(".list-selected-file").length > 0 ? 'Rename' : 'New Dir';
        }
        break;
      default:
        buttonText = mode;
        break;
    }
    return buttonText;
  }

  fileListElementsMake(mode, listElements, showInput, isTextures) {
    this.listElelmentsLength = listElements.length
    
    showInput ? $("#modal-input").show() : $("#modal-input").hide();
    showInput ? $("#modal-file").show() : $("#modal-file").hide();

    $("#modal-content").html('')
    $("#modal-message").html('')
    $(".commander-container").css('grid-template-columns', '33% 33% 33%').css('margin-bottom', '0')

    let getdirs = this.makeDirStructure()

    // button and input options
    if (isTextures) {
      $("#modal-file").hide(); $("#modal-input").show();

      this.textureDir.length == 0 ? $("#modal-back").hide() : $("#modal-back").show();

      if (this.textureDir.length == 2) {
        $("#modal-file").show(); $("#modal-input").hide();
      } 
    } else {
      $("#modal-file").hide()
    }

    let index = 0; let listElelmentsNum = listElements.length - 1; let elements = '';
    listElements.forEach(fileOrDir => {
      // TEXTURES
      if (isTextures) {
        if (this.textureDir.length == 2) {
          if (listElements.length == '1') $(".commander-container").css('grid-template-columns', '100%').css('margin-bottom', '30px')
          // LIST TEXTURES
          const timestamp = new Date().getTime()
          elements += `
          <div class="list-element pos-relative text-center" data-filename="${fileOrDir.name}" data-mode="${mode}">
            <img src="./data/${getdirs}/${fileOrDir.name}.${fileOrDir.extension}?t=${timestamp}" alt="${fileOrDir.name}.${fileOrDir.extension}" class="pic-pix w-100 max-250px">`;
            if (listElements.length > '1') {
              if (index != 0) elements += `<div class="texturepic-left-icon" data-orientation="left">⇐</div>`;
              if (index != listElelmentsNum) elements += `<div class="texturepic-right-icon" data-orientation="right">⇒</div>`;
            }
            elements += `
            <div class="texturepic-del-icon">✖</div>
            <div class="pic-name-div">
              <span>${fileOrDir.name}</span><span>.${fileOrDir.extension}</span>
            </div>
          </div>`
        } else {
          // LIST DIRS
          elements += `
          <div class="list-element text-uppercase fw-bold" data-filename="${fileOrDir}" data-mode="${mode}">
            <span class="cursor-pointer">${fileOrDir}</span>
          </div>`
        }
      } else if (fileOrDir.extension == 'tuc' || fileOrDir.extension == 'mtuc' || fileOrDir.extension == 'otuc') {
        // LOAD OR SAVE
        elements += `
        <div class="list-element cursor-pointer" data-filename="${fileOrDir.name}" data-ext="${fileOrDir.extension}" data-mode="${mode}">
          <div class="cursor-pointer">
            <span>${fileOrDir.name}</span><span>.${fileOrDir.extension}</span>
          </div>
        </div>`
      }
      index++
    });

    let buttonText = this.modalActionButtonText(mode, isTextures)

    $("#modal-content").append(elements)
    $("#modal-container .modal-action-button").html(buttonText).attr('mode', mode).prop('disabled', true)
    $("#modal-container .modal-delete-button").prop('disabled', true)
    $("#modal-content").show()
  }

  makeDirStructure(bring) {
    let getdirs = '';
    if (bring) {
      bring.forEach(list => {
        getdirs += `${list}/`;
      });
      return getdirs;
    }

    if (this.textureDir.length > 0) {
      this.textureDir.forEach(list => {
        getdirs += `${list}/`;
      });
    }
    return getdirs;
  }

  refreshActionList() {
    let selectedMesh = this.map.data[this.map.aid].find(mesh => mesh.id == this.mouse.selectedMeshId)
    $("#actions .list").html('')
    let elements = ''
  
    if (selectedMesh?.actions && selectedMesh.actions.length > 0) {
      selectedMesh.actions.forEach((actionId, index) => {
        let actionObj = this.map.actions.find(act => act.id == actionId)
        if (actionObj) {
          elements += `
          <div class="pos-relative">
            <div class="inline-block mb-3">
              <span class="action-id-box me-3 text-bold">${actionObj.name}</span>
            </div>
            <span class="delete-action ms-3" data-actionindex-id="${index}" data-mesh-id="${this.mouse.selectedMeshId}">⊗</span>
          </div>`
        }
      });
    } else {
      elements = '<div class="inline-block text-center w-100 mb-3"><span>None</span></div>'
    }
  
    $("#actions .list").html(elements)
  }

  refreshBeingDataDOM(selectedBeingData) {
    $("input[name='selected-being-name']").val(selectedBeingData.name)
    $("input[name='being-p-X']").val(selectedBeingData.p.x); $("input[name='being-p-Y']").val(selectedBeingData.p.y); $("input[name='being-p-Z']").val(selectedBeingData.p.z);
    $("input[name='being-angle']").val(selectedBeingData.angle); $("input[name='being-color']").val(selectedBeingData.color); $("input[name='being-intensity']").val(selectedBeingData.intensity); $("input[name='being-distance']").val(selectedBeingData.distance); $("select[name='being-edit-color']").val(selectedBeingData.editcolor);  $("select[name='being-gravity']").val(selectedBeingData.gravity == 1 ? '1' : '0'); $("input[name='being-ratio']").val(selectedBeingData.ratio); $("input[name='being-speed']").val(selectedBeingData.speed); $("input[name='being-energy']").val(selectedBeingData.energy); $("input[name='being-damage']").val(selectedBeingData.damage);$("select[name='being-active']").val(selectedBeingData.active == 1 ? '1' : '0');
    // ANIM POINTS
    if (this.gamedata.beingoptions[selectedBeingData.filename]?.animationpoints) {
      $("select[name='ap-active']").val(selectedBeingData.apactive == 1 ? '1' : '0').prop('disabled', false)
      let optionsList = ``
      for (const name of Object.keys(this.gamedata.beingoptions[selectedBeingData.filename].animationpoints)) {
        optionsList += `<option value="${name}">${name}</option>`
      }
      $("select[name='ap-name']").html('').append(optionsList).val(selectedBeingData.apname).prop('disabled', false)
    } else {
      $("select[name='ap-active']").val('0').prop('disabled', true)
      $("select[name='ap-name']").html('').prop('disabled', true)
    }
  }

  objectNameAndTextInfo() {    
    if (this.mouse.selectedMeshId !== null) {
      $("#selected-mesh-name-container").show()
      $("#selected-mesh-text-container").show()
    } else {
      $("#selected-mesh-name-container").hide().val('')
      $("#selected-mesh-text-container").hide().val('')
    }
  }

  initInputs() {
    var clone = this

    // SHOW / HIDE OBJECTNAME + TEXT
    $(document).on('click', () =>{
      this.objectNameAndTextInfo()
    });

    // mouse right button off
    $(document).on("contextmenu", function(event) {
      event.preventDefault()// console.log("Jobb klikk letiltva!")
    });

    $(document).on('keydown', (event) => {
      if (event.key === 'F11') return;
      if (!$(':focus').is('input, textarea')) {
        if (event.key == '1') $(".toolbar-icon[data-mode='move']").trigger('click');
        if (event.key == '2') $(".toolbar-icon[data-mode='origo']").trigger('click');
        if (event.key == '3') $(".toolbar-icon[data-mode='grebs']").trigger('click');
        if (event.key == '4')
          if (clone.mouse?.selectedTri && Object.keys(clone.mouse.selectedTri).length > 0) $(".toolbar-icon[data-mode='point']").trigger('click');
          else { $(".toolbar-icon[data-mode='point']").addClass('bg-red-p'); setTimeout(() => { $(".toolbar-icon[data-mode='point']").removeClass('bg-red-p')}, 100) }
        if (event.key == '5')
          if (clone.mouse?.selectedMeshId) $("#add-new-tri").trigger('click');
          else { $("#add-new-tri").addClass('bg-red-p'); setTimeout(() => { $("#add-new-tri").removeClass('bg-red-p')}, 100) }
        if (event.key == '6')
          if (clone.mouse?.selectedMeshId) $("#add-new-rec").trigger('click');
          else { $("#add-new-rec").addClass('bg-red-p'); setTimeout(() => { $("#add-new-rec").removeClass('bg-red-p')}, 100) }
 
        if (event.key == 'F6') $(".reset-center-button[data-name='XYview-canvas']").trigger('click');
        if (event.key == 'F7') $(".reset-center-button[data-name='XZview-canvas']").trigger('click');
        if (event.key == 'F8') $(".reset-center-button[data-name='ZYview-canvas']").trigger('click');

        if (event.key == 'i') {
          console.log('this.map:')
          console.log(this.map)

          console.log('this.map.data[this.map.aid]:')
          console.log(this.map.data[this.map.aid])

          console.log('this.map.structure')
          console.log(this.map.structure)

          console.log('this.map.player')
          console.log(this.map.player)

          console.log('this.map.lights')
          console.log(this.map.lights)

          console.log('this.map.actions')
          console.log(this.map.actions)

          console.log('this.map.beings')
          console.log(this.map.beings)

          //---
          console.log('this.gamedata')
          console.log(this.gamedata)
        }

        if (event.key == 'u') {
          console.log('this.refreshActionSelect')
          this.refreshActionSelect()
          console.log(this.map.actions)
        }

        if (event.key == 't') {
          let container = $('#menu-right'); let target = $('#textures-list');
          container.animate( { scrollTop: container.scrollTop() + target.offset().top - container.offset().top}, 50)
        }

        if (event.key == 'o') {
          let container = $('#menu-right'); let target = $('#object-list-head');
          container.animate( { scrollTop: container.scrollTop() + target.offset().top - container.offset().top}, 50)
        }

        if (event.key == 'c') {
          let container = $('#menu-right'); let target = $('#clipboard-container');
          container.animate( { scrollTop: container.scrollTop() + target.offset().top - container.offset().top}, 50)
        }

        if (event.key == 'ő') {
          console.log('this.textureDir')
          console.log(this.textureDir)
        }

        if (event.key == 'p') {
          console.log('this.map.actions')
          console.log(this.map.actions)
        }

        if (event.key == 'l') {
          this.refreshLightsList()
          $("#lights").toggle()
          console.log('this.map.lights')
          console.log(this.map.lights)
        }
      }
    });

    // FILE EXTENSION CHANGE
    $(document).on('change', '#modal-ext', function() {      
      let result = confirm(`Are you sure you want to change the file type? This may result in data loss!`)
      if (result) {
        let ext = $(this).val()
        clone.fileExtensionChange(ext)
      }
    });

    // FRAME CHANGE
    $(document).on('change', "select[name='frames']", function() {
      clone.map.aid = parseInt($(this).val())
      clone.mouseVariableReset(); clone.refreshFrameSelect();
      clone.refreshObjectList();  clone.fullRefreshCanvasGraphics();
    });

    // DELETE FRAME
    $(document).on('click', '#frame-delete', function() {
      if (clone.map.aid && clone.map.aid != 0) {
        let result = confirm(`Are you sure you want to delete the frame with ID [${clone.map.aid}]?`)
        if (result) {
          clone.map.data.splice(clone.map.aid, 1)
          clone.map.aid = Number(clone.map.aid) - 1
          clone.mouseVariableReset(); clone.refreshFrameSelect();
          clone.refreshObjectList();  clone.fullRefreshCanvasGraphics();
        }
      } else {
        alert(`You cannot delete the first frame!`)
      }
    });

    // CLONE FRAME
    $(document).on('click', '#frame-clone', function() {
      const deepData = clone.deepCopy(clone.map.data[clone.map.aid])
      clone.map.data.push(deepData)
      clone.map.aid = clone.map.data.length - 1
      clone.mouseVariableReset(); clone.refreshFrameSelect();
      clone.refreshObjectList();  clone.fullRefreshCanvasGraphics();
    });

    //////////////////
    // MESH ADD ACTION

    // ADD NEW ACTION
    $(document).on('click', "#actions button[name='add-action']", function() {
      const selectedActionId = parseInt($("select[name='actions-selector']").val())
      const selectedMesh = clone.map.data[clone.map.aid].find(mesh => mesh.id == clone.mouse.selectedMeshId)
    
      if (!selectedMesh) return
      if (!selectedMesh.actions) selectedMesh.actions = []
    
      // ADDED ONLY IF NOT ISSET
      if (!selectedMesh.actions.includes(selectedActionId)) {
        selectedMesh.actions.push(selectedActionId)
      }
    
      clone.refreshActionList()
    })

    // REMOVE ISSET ACTION
    $(document).on('click', ".delete-action", function() {
      let meshId = parseInt($(this).attr('data-mesh-id'))
      let actionIndexId = parseInt($(this).attr('data-actionindex-id'))
    
      let selectedMesh = clone.map.data[clone.map.aid].find(mesh => mesh.id == meshId)
      if (selectedMesh && Array.isArray(selectedMesh.actions)) {
        selectedMesh.actions.splice(actionIndexId, 1)
      }
    
      clone.refreshActionList()
    });

    // MENU ADD ACTION

    // CLOSE ALL ACTION ELEMENT
    $(document).on('click', "#modal-close-all-action", function() {
      const eyeButtons = $(".eye-switch")

      for (const button of eyeButtons) {
        const $button = $(button)
        const animActionId = parseInt($button.attr('data-action-id'))
        const animEventId = parseInt($button.attr('data-event-id'))

        let $container
        if (animActionId && animEventId) {
          $container = $(`.eye-container[data-action-id='${animActionId}'][data-event-id='${animEventId}']`)
        } else if (animActionId) {
          $container = $(`.eye-container[data-action-id='${animActionId}']`)
        }

        if ($container?.is(":visible")) {
          $container.hide()
          $button.text('═')
        }
      }
    });

    // CLOSE ALL EVENT ELEMENT close-all-event
    $(document).on('click', ".close-all-event", function() {
      let actionId = $(this).attr('data-action-id')
      $(`.event-container[data-action-id='${actionId}']`).each(function() {
        const eyeButton = $(this).find(".eye-switch")
        if (eyeButton) {
          if (eyeButton.html() == '👁') {
            eyeButton.trigger('click')
            eyeButton.html('═')
          }
        }
      });
    });

    // ADD ANIMACTION
    $(document).on('click', "#modal-add-action", () => {
      const maxId = Math.max(0, ...this.map.actions.map(a => a.id || 0))
      AnimAction.setInstanceCount(maxId)
    
      const newAction = new AnimAction()
      this.map.actions.push(newAction)
    
      let element = this.gameActionsElementMaker(newAction)
      $("#gameaction-container").append(element)
    });

    // DELETE ANIMACTION
    $(document).on('click', ".animaction-delete", function() {
      let animActionId = $(this).attr('data-action-id')
      
      let trueDelete = (confirm(`Are you seure delete the id:${animActionId} Animacion Action?`)) ? true : false;
      if (trueDelete) {
        let index = clone.map.actions.findIndex(data => data.id == animActionId)
        if (index !== -1) {
          // DELETE ALL USED ACTION ID IN MAP.DATA
          clone.map.data[clone.map.aid].forEach(mesh => {
            if (Array.isArray(mesh?.actions) && mesh.actions.includes(animActionId)) {
              mesh.actions = mesh.actions.filter(id => id != animActionId);
            }
          });
          // DELETE ACTION
          clone.map.actions.splice(index, 1);
          $(`.animaction-container[data-action-id='${animActionId}']`).remove()
          clone.refreshActionSelect()
          clone.refreshActionList()
        }
      }
    });

    // MOVE ANIMACTION
    $(document).on('click', ".animaction-move", async function() {
      let animActionId = parseInt($(this).attr('data-action-id'))
      let animacionDirection = parseInt($(this).attr('data-direction'))
      let buttonElement = $(`.animaction-move[data-action-id='${animActionId}'][data-direction='${animacionDirection}']`)

      let index = clone.map.actions.findIndex(data => data.id == animActionId)
      if (index !== -1) {
        let firstIndex = index
        let secondIndex = firstIndex + animacionDirection
        if (clone.map.actions[firstIndex] && clone.map.actions[secondIndex]) {
          [clone.map.actions[firstIndex], clone.map.actions[secondIndex]] = [clone.map.actions[secondIndex], clone.map.actions[firstIndex]]
          buttonElement.addClass('bg-green')
          await clone.wait(100)
          buttonElement.removeClass('bg-green')
          clone.gameActionsListMaker()
          $("#modal-close-all-action").trigger('click')
        } else {
          buttonElement.addClass('bg-red')
          setTimeout(()=>{buttonElement.removeClass('bg-red')}, 100)
        }
      }
    });

    // MOVE EVENT
    $(document).on('click', ".event-move", async function() {
      let animActionId = parseInt($(this).attr('data-action-id'))
      let animEventId = parseInt($(this).attr('data-event-id'))
      let animacionDirection = parseInt($(this).attr('data-direction'))
      let buttonElement = $(`.event-move[data-action-id='${animActionId}'][data-event-id='${animEventId}'][data-direction='${animacionDirection}']`)

      let index = clone.map.actions.findIndex(data => data.id == animActionId)
      if (index !== -1) {
        
        let firstEventIndex = clone.map.actions[index].events.findIndex(event => event.id == animEventId)
        let secondEventIndex = firstEventIndex + animacionDirection

        if (clone.map.actions[index].events[firstEventIndex] && clone.map.actions[index].events[secondEventIndex]) {
          [clone.map.actions[index].events[firstEventIndex], clone.map.actions[index].events[secondEventIndex]] = [clone.map.actions[index].events[secondEventIndex], clone.map.actions[index].events[firstEventIndex]]

          buttonElement.addClass('bg-green')
          await clone.wait(100)
          buttonElement.removeClass('bg-green')
          clone.gameActionsListMaker()

          $(`.close-all-event[data-action-id='${animActionId}']`).trigger('click')
        } else {          
          buttonElement.addClass('bg-red')
          setTimeout(()=>{buttonElement.removeClass('bg-red')},100)
        }
      }
    });

    // EVENT EYE SWITCH
    $(document).on('click', ".eye-switch", async function() {
      let animActionId = parseInt($(this).attr('data-action-id'))
      let animEventId = parseInt($(this).attr('data-event-id'))

      if (animActionId && animEventId) {
        // event
        let buttonElement = $(`.eye-switch[data-action-id='${animActionId}'][data-event-id='${animEventId}']`)
  
        buttonElement.addClass('bg-orange')
        await clone.wait(60)
        buttonElement.removeClass('bg-orange')
  
        let container = $(`.eye-container[data-action-id='${animActionId}'][data-event-id='${animEventId}']`);
        container.toggle(0, function () {
          if ($(this).is(':visible')) buttonElement.text('👁'); else buttonElement.text('═');
        });
      } else if (animActionId) {
        // action
        let buttonElement = $(`.action-eye.eye-switch[data-action-id='${animActionId}']`)       

        buttonElement.addClass('bg-orange')
        await clone.wait(60)
        buttonElement.removeClass('bg-orange')

        let container = $(`.eye-container[data-action-id='${animActionId}']`);
        container.toggle(0, function () {
          if ($(this).is(':visible')) buttonElement.text('👁'); else buttonElement.text('═');
        });
      }
    });

    // DELETE ANIMACTION
    $(document).on('click', ".event-delete", function() {
      let animActionId = $(this).attr('data-action-id')
      let animEventId = parseInt($(this).attr('data-event-id'))

      let trueDelete = (confirm(`Are you seure delete the id:${animActionId} Event?`)) ? true : false;
      if (trueDelete) {
        let index = clone.map.actions.findIndex(data => data.id == animActionId)
        if (index !== -1) {
          let eventIndex = clone.map.actions[index].events.findIndex(event => event.id == animEventId)
          clone.map.actions[index].events.splice(eventIndex, 1)
          $(`.event-container[data-action-id='${animActionId}'][data-event-id='${animEventId}']`).remove()
        }
      }
    });

    // INPUTS
    // ANIMACTION-NAME
    $(document).on('input', "input[name='animaction-name']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = this.map.actions.find(action => action.id == selectedActionId)
      if (animActionRow) {
        animActionRow.name = $(event.target).val().toUpperCase()
        $(event.target).val(animActionRow.name)
      } 
    });

    // DISTANCE-FAR
    $(document).on('input', "input[name='distance-far']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) animActionRow.conditions.distance_far = parseFloat($(event.target).val())
    });

    // DISTANCE-NEAR
    $(document).on('input', "input[name='distance-near']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) animActionRow.conditions.distance_near = parseFloat($(event.target).val())
    });

    // SUCCESS-TEXT
    $(document).on('input', "textarea[name='success-text']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) animActionRow.conditions.success_text = $(event.target).val()
    });

    // FAILED-TEXT
    $(document).on('input', "textarea[name='failed-text']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) animActionRow.conditions.failed_text = $(event.target).val()
    });

    // CHECKBOXS

    // SELECTS
    // CLICK
    $(document).on('change', "select[name='click']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) animActionRow.conditions.click = $(event.target).val()        
    });

    // BUTTONS
    // ADD IN ARRAY
    $(document).on('mousedown', "button[name='add-array']", (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        let objectId = parseInt($(`select[name='${selectedElementName}'][data-action-id='${selectedActionId}']`).val())
        let objectDatas = animActionRow.conditions[selectedElementName]        
        if (isNaN(objectId) || objectDatas.includes(objectId)) {
          event.preventDefault(); event.stopPropagation();
        } else {          
          objectDatas.push(objectId)
          $(`.action-selected-box-container[data-action-id='${selectedActionId}']`).html(this.arrayElementMaker(selectedElementName, selectedActionId, animActionRow.conditions[selectedElementName]))
        }
      }
    });

    // DELETE IN ARRAY
    $(document).on('mousedown', '.delete-arrayrow', (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedObjectId = parseInt($(event.target).attr('data-object-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        let index = animActionRow.conditions[selectedElementName].indexOf(selectedObjectId);
        if (index !=-1) {
          animActionRow.conditions[selectedElementName].splice(index, 1)
          $(`.action-selected-box-container[data-action-id='${selectedActionId}']`).html(this.arrayElementMaker(selectedElementName, selectedActionId, animActionRow.conditions[selectedElementName]))
        }
      }
    });

    // OBJECT RATIO INPUT
    $("#object-ratio").on('input', function() {
      clone.map.ratio = Number($(this).val())
      // console.log(clone.map.ratio)
    });

    // OBJECT EAT INPUT
    $("#object-eat").on('input', function() {
      clone.map.eat = $(this).val()
      // console.log(clone.map.eat)
    });

    // OBJECT EATTYPE SELECT
    $("#object-eattype").on('change', function() {
      clone.map.eattype = $(this).val()
      // console.log(clone.map.eattype)
    });

    // OBJECT READ INPUT
    $("#object-read").on('input', function() {
      clone.map.read = $(this).val()
      // console.log(clone.map.read)
    });

    // OBJECT TEXT INPUT
    $("#object-text").on('input', function() {
      clone.map.text = $(this).val()
      // console.log(clone.map.text)
    });

    //////////
    // EVENT 

    // ADD EVENT
    $(document).on('click', ".add-event", function(event) {
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))

      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        animActionRow.addNewEvent()
        let element = clone.gameActionsElementMaker(animActionRow)
        $(`#gameaction-container .animaction-container[data-action-id='${animActionRow.id}']`).html(element)
      }
    });

    // EVENT-NAME
    $(document).on('input', "input[name='event-name']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow.name = $(event.target).val().toUpperCase()
        $(event.target).val(eventRow.name)
        $(`input[name='event-name'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val($(event.target).val())
      }
    });

    // TIMER
    $(document).on('input', "input[name='timer']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {  
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow.timer = $(event.target).val()
        $(`input[name='timer'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val(parseInt($(event.target).val()))
      }
    });

    // AUTOSWITCH
    $(document).on('input', "input[name='autoswitch']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow.autoswitch = $(event.target).prop('checked')
      }
    });

    // INTERVAL
    $(document).on('input', "input[name='interval']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow.interval[0] = $(event.target).prop('checked')
      }
    });

    // INTERVAL COUNTER
    $(document).on('input', "input[name='interval-counter']", (event) => {
      let selectedActionId = $(event.target).attr('data-action-id')
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {  
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow.interval[1] = parseInt($(event.target).val())
        $(`input[name='interval-counter'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val(parseInt($(event.target).val()))
      }
    });

    // ADD IN ARRAY
    $(document).on('mousedown', "button[name='add-event-object']", (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        if (eventRow) {
          let objectId = parseInt($(`select[name='${selectedElementName}'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val())
          let objectDatas = eventRow[selectedElementName]
          if (isNaN(objectId) || eventRow[selectedElementName].includes(objectId)) {
            event.preventDefault(); event.stopPropagation();
          } else {
            objectDatas.push(objectId)
            $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayElementEventMaker(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
          }
        }
      }
    });

    // DELETE IN EVENT ARRAY
    $(document).on('mousedown', '.delete-event-arrayrow', (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = parseInt($(event.target).attr('data-event-id'))
      let selectedObjectId = parseInt($(event.target).attr('data-object-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        let index = eventRow[selectedElementName].indexOf(selectedObjectId);
        if (index !=-1) {
          eventRow[selectedElementName].splice(index, 1)
          $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayElementEventMaker(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
        }
      }
    });

    // ADD MOVE FX
    $(document).on('mousedown', "button[name='add-movefx']", (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        if (eventRow) {
          let meshValue = $(`select[name='moveactions-mash'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()
          let movefxValue = $(`select[name='moveactions-movefx'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()
          if (meshValue && movefxValue) {
            meshValue = parseInt(meshValue)
            movefxValue = parseInt(movefxValue)
            let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == meshValue && y == movefxValue )
            if (index == -1) {
              eventRow.moveactions.push([meshValue, movefxValue])
              $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
            }
          }
        }
      }
    });

    // DELETE MOVE FX
    $(document).on('mousedown', '.delete-movefx', (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = parseInt($(event.target).attr('data-event-id'))
      let meshId = parseInt($(event.target).attr('data-mesh-id'))
      let moveFxId = parseInt($(event.target).attr('data-movefx-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)        
        let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == meshId && y == moveFxId )
        if (index != -1) {
          eventRow[selectedElementName].splice(index, 1)
          $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
        }
      }
    });

    // ADD MOVE FX LIGHT
    $(document).on('mousedown', "button[name='add-lightfx']", (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        if (eventRow) {
          let lightValue = $(`select[name='light-id'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()
          let lightfxValue = $(`select[name='light-fx'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()
          if (lightValue && lightfxValue) {
            lightValue = parseInt(lightValue)
            lightfxValue = parseInt(lightfxValue)
            let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == lightValue && y == lightfxValue )
            if (index == -1) {
              eventRow.lightfx.push([lightValue, lightfxValue])
              $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker2(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
            }
          }
        }
      }
    });

    // DELETE MOVE FX LIGHT
    $(document).on('mousedown', '.delete-lightfx', (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = parseInt($(event.target).attr('data-event-id'))
      let lightId = parseInt($(event.target).attr('data-light-id'))
      let lightfxId = parseInt($(event.target).attr('data-lightfx-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        eventRow[selectedElementName] ??= []
        let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == lightId && y == lightfxId )
        if (index != -1) {
          eventRow[selectedElementName].splice(index, 1)
          $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker2(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
        }
      }
    });

    //---

    // ADD MOVE FX BEING
    $(document).on('mousedown', "button[name='add-beingfx']", (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = $(event.target).attr('data-event-id')
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)
        if (eventRow) {
          let beingValue = $(`select[name='being-id'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()
          let beingfxValue = $(`select[name='being-fx'][data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}']`).val()

          if (beingValue && beingfxValue) {
            beingValue = parseInt(beingValue)
            beingfxValue = parseInt(beingfxValue)
            eventRow[selectedElementName] ??= []
            let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == beingValue && y == beingfxValue)
            if (index == -1) {
              eventRow.beingfx.push([beingValue, beingfxValue])
              $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker3(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
            }
          }
        }
      }
    });

    // DELETE MOVE FX BEING
    $(document).on('mousedown', '.delete-beingfx', (event) => {
      let selectedElementName = $(event.target).attr('data-element-name')
      let selectedActionId = parseInt($(event.target).attr('data-action-id'))
      let selectedEventId = parseInt($(event.target).attr('data-event-id'))
      let beingId = parseInt($(event.target).attr('data-being-id'))
      let beingfxId = parseInt($(event.target).attr('data-beingfx-id'))
      const animActionRow = AnimAction.findActionById(clone, selectedActionId)
      if (animActionRow) {
        const eventRow = AnimAction.findEventById(animActionRow, selectedEventId)        
        let index = eventRow[selectedElementName].findIndex( ([x, y]) => x == beingId && y == beingfxId )
        if (index != -1) {
          eventRow[selectedElementName].splice(index, 1)
          $(`.action-event-selected-box-container[data-action-id='${selectedActionId}'][data-event-id='${selectedEventId}'][data-element-name='${selectedElementName}']`).html(this.arrayActionElementEventMaker3(selectedElementName, selectedActionId, selectedEventId, eventRow[selectedElementName]))
        }
      }
    });

    //---

    // RESET PICTURE
    $(document).on('click', '#texture-minipic-reset', function() {
      clone.mouse.selectedTri.texture.name = 'notexture'
      if (clone.mouse.selectedLock && clone.mouse.selectedLock.texture?.name) clone.mouse.selectedLock.texture.name = 'notexture';
      $(this).next().attr('src', '.\\data\\notexture.png')
      clone.refreshScreen()
    });

    // PLAYER POSITION MODIFY
    $("input[name='player-x'], input[name='player-y'], input[name='player-z'], input[name='player-fYaw'], input[name='player-fXaw']").on('input', function() {
        clone.refreshPlayerPos('modify')
    });

    // VIEW BUTTONS
    $(".view-buttons").on('click', function() {
      let value = $(this).val()
      let name = $(this).attr('name')

      // All OFF
      $(".view-buttons").val(false).text('OFF')

      value = (value == 'false') ? true : false;
      $(this).val(value)
      if (value) {
        $(this).text('ON')
        clone.selectedView = name
      } else {
        $(this).text('OFF')
      }

      clone.fullRefreshCanvasGraphics()
    });

    // MOVE PICTURES
    $(document).on("click", ".list-element .texturepic-right-icon, .list-element .texturepic-left-icon", async function() {
      let orientation = $(this).attr('data-orientation')

      let filename1 = $(this).closest('.list-element').attr('data-filename') + '.png'

      let filename2
      if (orientation == 'right') filename2 = $(this).closest('.list-element').next().attr('data-filename')  + '.png';
      else if (orientation == 'left') filename2 = $(this).closest('.list-element').prev().attr('data-filename')  + '.png';
      else return;

      if (filename1 && filename2) {
        let actdir = clone.makeDirStructure()
  
        let response = await clone.fetchData({ ajax: true, actdir: actdir, filename1: filename1, filename2: filename2 })
        if (response?.success) {
          $('#modal-file').val('')
          clone.textureFunction('textures')
        } else {
          $("#modal-message").html(`<span class="text-center text-danger">${response?.error}</span>`)
          setTimeout(() => { $("#modal-message").html('') }, 4000)
        }
      }
    });

    // DELETE IMAGE
    $(document).on("click", ".list-element .texturepic-del-icon", async function() {
      let filename = $(this).closest('.list-element').attr('data-filename')
      if (filename) {
        let getdirs = clone.makeDirStructure()
        let trueDelete = (confirm(`Are you seure delete the ${filename} picture?`)) ? true : false;
        if (trueDelete) {
          const response = await clone.fetchData({ ajax: true, addgetdirs: getdirs, deletefilename: filename + '.png' })
          if (response?.success) {
            $('#modal-file').val('')
            clone.textureFunction('textures')
          } else {
            $("#modal-message").html(`<span class="text-center text-danger">${response?.error}</span>`)
            setTimeout(() => { $("#modal-message").html('') }, 4000)
          }
        }
      }
    });

    // MODAL CONTENT CREATE
    $(".modal-button").on('click', async function() {
      let mode = $(this).attr('data-mode')

      if (mode == 'import' && !clone.mouse.selectedMeshId) {
        alert('You must select the object you will import into!')
        return;
      }

      if (mode) $("#modal-title").html(mode);
      $("#modal-container").attr('data-mode', mode)

      // NEW
      if (mode == 'new') {
        let result = confirm(`Are you sure you want to new file?`)
        if (result) {

          let typeResult = confirm(`If you want to edit MAP, press YES, if you want to edit an OBJECT, press NO.`)
          let ext = (typeResult) ? 'mtuc' : 'otuc';
          $("#modal-ext").val(ext)

          delete clone.map; clone.map = null;
          clone.mapVariableReset(ext)

          clone.clipboardMemory = { tris: [], meshs: [], }

          clone.graph.map =  clone.map
          clone.options.origo = new Vec3D(0,0,0)
          clone.mapMemory = []
          clone.textureDir = []

          clone.mouseVariableReset()
          $("#selected-mesh-container, #selected-texture-container, #selected-tri-container, #selected-locket-container").hide()
          $("#filename").html('noname')
          
          clone.backButtonDesign(); clone.refreshLightsList(); clone.refreshBeingsList();
          clone.refreshFrameSelect(); clone.refreshObjectList();
          clone.refreshAnimationsList(); clone.fullRefreshCanvasGraphics();

          // CENTERING ORIGO
          $(".reset-center-button[data-name='XYview-canvas']").trigger('click');
          $(".reset-center-button[data-name='XZview-canvas']").trigger('click');
          $(".reset-center-button[data-name='ZYview-canvas']").trigger('click');
        }

        return;
      }

      // FAST SAVE
      if (mode == 'fastsave') {
        let filename = $("#filename").text()
        let ext = $("#modal-ext").val()

        if (filename && ext) {
          let saveMapData = JSON.stringify(clone.getCloneMapData(clone))

          const responseSave = await clone.fetchData({ ajax: true, save: true, filename, ext: ext, mapdata: saveMapData }); // console.log('response:'); console.log(responseSave);
          if (responseSave?.success) {
            $(".modal-button[data-mode='fastsave']").addClass('text-success fw-bold')
          } else {
            $(".modal-button[data-mode='fastsave']").addClass('text-danger fw-bold')
          }

          setTimeout(() => {
            $(".modal-button[data-mode='fastsave']").removeClass('text-success').removeClass('text-danger').removeClass('fw-bold')
          }, 1000);
        }
        return;
      }

      // INFO

      if (mode == 'info') {
        const infoSections = [
          {
            id: 'layout',
            title: '1. Editor Layout',
            intro: 'The 3D Editor is used to create game maps, 3D objects, and animations. A triangle is the smallest part of a 3D surface. Triangles make objects (meshes), and objects can be placed in groups.',
            rows: [
              ['Top Menu', 'File tools, editing tools, undo, and other commands.'],
              ['View Windows', 'See and edit the scene in 3D or from different 2D directions.'],
              ['Right Panel', 'Manage objects, triangles, textures, lights, beings, and settings.']
            ]
          },
          {
            id: 'files',
            title: '2. Files and Project Types',
            intro: 'The editor supports two main file types: MTUC for maps and OTUC for objects.',
            rows: [
              ['MTUC (Map)', 'Build levels with objects, lights, beings, and game actions.'],
              ['OTUC (Object)', 'Build individual 3D objects and frame-based animations.'],
              ['New', 'Create a new map or object project.'],
              ['Load', 'Open a saved file.'],
              ['Save', 'Save the current project with a chosen file name.'],
              ['Fast Save', 'Quickly save using the current file name.'],
              ['Import', 'Insert an external object into the selected group.'],
              ['Textures', 'Manage texture files and folders.'],
              ['Game Actions', 'Edit actions used in the game.'],
              ['Info', 'Open this user guide.']
            ],
            note: 'Save your work before loading another file or changing the project type. Changing the type may remove some data.'
          },
          {
            id: 'views',
            title: '3. Views and Navigation',
            intro: 'There is one 3D view and three 2D views. Each 2D view shows two axes.',
            rows: [
              ['3D View (F1)', 'See the scene in 3D.'],
              ['XY View (F2)', 'Edit along the X and Y axes.'],
              ['XZ View (F3)', 'Edit along the X and Z axes.'],
              ['ZY View (F4)', 'Edit along the Z and Y axes.'],
              ['Ratio', 'Set the zoom level of a 2D view.'],
              ['Freq.', 'Set the grid step size.'],
              ['10 / 50 / 250 / 500 / 1000 / 2500 / 5000', 'Quick zoom presets.'],
              ['Fullscr.', 'Expand or restore the selected view.'],
              ['Dots', 'Show or hide editing points.'],
              ['Grid', 'Show or hide the grid.'],
              ['Grid Value', 'Show the current grid spacing.'],
              ['Reset Center', 'Move the view back to its default center.'],
              ['3D: Textured', 'Turn texture display on or off.'],
              ['3D: Fill', 'Turn filled surfaces on or off.'],
              ['3D: Grid', 'Turn the 3D guide grid on or off.'],
              ['3D: Realtime', 'Turn continuous 3D updating on or off.']
            ],
            note: 'Use the mouse wheel to zoom. Use Move to pan a 2D view. Click the 3D view to look around with the mouse, and press Esc to release the mouse.'
          },
          {
            id: 'tools',
            title: '4. Editing Tools',
            intro: 'Select a tool to change what happens when you click in a view.',
            rows: [
              ['Move (1)', 'Move or pan a 2D view.'],
              ['Origo (2)', 'Move the editing origin. If a light or being is selected, change its position.'],
              ['Grebs (3)', 'Select an object in a 2D view.'],
              ['Point (4)', 'Move a point of the selected triangle.'],
              ['Add Triangle (5)', 'Create a triangle by choosing three points.'],
              ['Add Rectangle (6)', 'Create a rectangle by choosing two opposite corners.']
            ],
            note: 'Select an object before adding a triangle or rectangle. Right-click the Grebs tool to change the selection order for overlapping objects.'
          },
          {
            id: 'objects',
            title: '5. Objects and Groups',
            intro: 'The Object List shows a tree of objects and their triangles. A group can contain triangles and other groups.',
            rows: [
              ['Add New Object', 'Create a new main object group.'],
              ['Click an Object Name', 'Select the object and open its settings.'],
              ['Open / Close', 'Expand or collapse a group.'],
              ['Show / Hide', 'Show or hide an object.'],
              ['Add Group', 'Create a child group inside another group.'],
              ['Duplicate', 'Copy an object and its children.'],
              ['Up / Down', 'Change the order of objects in the list.'],
              ['Move Back Parent', 'Move an object one level up in the group tree.'],
              ['Blend into Parent', 'Merge an object\'s triangles into its parent group.'],
              ['Cut / Copy', 'Move or copy an object to the clipboard.'],
              ['Delete Group', 'Delete a group and its children.']
            ],
            note: 'You can also change an object\'s name, description, line color, Pervious setting, and active state.'
          },
          {
            id: 'triangles',
            title: '6. Triangles and Textures',
            intro: 'Every surface is made from triangles. A triangle has three 3D points and three texture coordinates.',
            rows: [
              ['Add Triangle', 'Click three points to create a new triangle.'],
              ['Add Rectangle', 'Choose two opposite corners. The editor creates two triangles.'],
              ['P1 / P2 / P3', 'Change the X, Y, and Z position of each point.'],
              ['U / V', 'Change how the texture is placed on the triangle.'],
              ['Normal', 'Set which side of the surface is used.'],
              ['Transparent', 'Turn transparency on or off.'],
              ['Animate / AnimSpeed', 'Set animated texture options.'],
              ['Delete', 'Delete the selected triangle.'],
              ['Texture List', 'Choose a texture and apply it to a selected triangle.'],
              ['Texture Ratio U / V', 'Change horizontal and vertical texture scale.'],
              ['Texture Positions', 'Use a preset texture alignment.'],
              ['Invert Normal', 'Reverse the order of the triangle points.'],
              ['Move Points', 'Change the order of the points.'],
              ['Textures File Manager', 'Upload, rename, reorder, or delete PNG images and folders.']
            ],
            note: 'Hold down the left Ctrl key to link two triangles. The linked triangle is highlighted in green in the list. Click its minus (−) icon to remove the link.<br>Animated textures can use several image frames.'
          },
          {
            id: 'transform',
            title: '7. Move, Rotate, and Copy',
            intro: 'Use these controls to change the selected geometry or manage the clipboard.',
            rows: [
              ['Move Size', 'Set the distance used by each move step.'],
              ['Angle Size', 'Set the amount of rotation.'],
              ['Direction Buttons', 'Move along the axes of the selected view.'],
              ['Rotate', 'Rotate an object or surface.'],
              ['Mirror', 'Mirror the geometry.'],
              ['Clipboard Insert', 'Paste items from the clipboard.'],
              ['Clipboard Insert & Delete', 'Paste items, then remove the pasted clipboard data.'],
              ['Clipboard Reset', 'Clear the clipboard.'],
              ['Back', 'Undo a previous editing state.']
            ],
            note: 'The editor keeps up to 30 saved undo states.'
          },
          {
            id: 'lights-beings',
            title: '8. Lights and Beings',
            intro: 'Lights and beings are mainly used when editing a map.',
            rows: [
              ['Lights: Add New Light', 'Place a new light source.'],
              ['Lights: Show / Hide All', 'Show or hide all lights in the editor.'],
              ['Lights: Name', 'Change the light name.'],
              ['Lights: Position X / Y / Z', 'Set the light position.'],
              ['Lights: Color', 'Set the light color.'],
              ['Lights: Intensity', 'Set the brightness.'],
              ['Lights: Distance', 'Set how far the light reaches.'],
              ['Lights: Duplicate / Delete', 'Copy or remove a light.'],
              ['Beings: Add New Being', 'Place a being of the selected type.'],
              ['Beings: Show / Hide All', 'Show or hide all beings in the editor.'],
              ['Beings: Let Go', 'Clear the current being selection.'],
              ['Beings: Position X / Y / Z', 'Set the being position.'],
              ['Beings: Angle', 'Turn the being.'],
              ['Beings: Ratio', 'Change its scale.'],
              ['Beings: Speed', 'Set its speed.'],
              ['Beings: Energy / Damage', 'Set its energy and damage values.'],
              ['Beings: Gravity / Active', 'Change gravity and active settings.'],
              ['Beings: Duplicate / Delete', 'Copy or remove a being.']
            ]
          },
          {
            id: 'animation',
            title: '9. Frames and Animations',
            intro: 'Object projects can use several frames. Each frame contains one version of the object. An animation plays selected frames in order.',
            rows: [
              ['Frame Select', 'Choose the frame to edit.'],
              ['Clone Frame', 'Copy the current frame into a new frame.'],
              ['Delete Frame', 'Delete a frame. The first frame cannot be deleted.'],
              ['Add Animation', 'Create a new animation.'],
              ['Add Animation Frame', 'Add a frame to the selected animation.'],
              ['Play / Stop', 'Start or stop an animation preview.'],
              ['Repeat', 'Choose one-time or looping playback.'],
              ['Up / Down', 'Change the order of animation frames.'],
              ['Segment', 'Set how many steps are used between frames.']
            ]
          },
          {
            id: 'actions',
            title: '10. Game Actions',
            intro: 'Game Actions let you make objects react in the game. An Action has conditions and one or more Events.',
            rows: [
              ['Add Action', 'Create a new action.'],
              ['Action Name', 'Set the action name.'],
              ['Click', 'Choose how it starts: Auto, Auto Once, Mousedown, or Double Click.'],
              ['Distance Near / Far', 'Set the distance needed to activate the action.'],
              ['Isset Objects', 'Choose items the player must have.'],
              ['Success Text', 'Text shown when the action succeeds.'],
              ['Failed Text', 'Text shown when the action fails.'],
              ['Add Event', 'Add a new step to the action.'],
              ['Timer', 'Delay before the event, in milliseconds.'],
              ['Interval / Counter', 'Control repeated events.'],
              ['Add Objects', 'Give items to the player.'],
              ['Add Sound', 'Play a sound.'],
              ['MoveFx', 'Run a movement effect on an object.'],
              ['LightFx', 'Run a lighting effect.'],
              ['BeingFx', 'Run an effect linked to a being.'],
              ['Up / Down / Delete', 'Reorder or remove an event.']
            ],
            note: 'Connect the Action to the correct map object, then save your work.'
          },
          {
            id: 'keys',
            title: '11. Keyboard Shortcuts',
            intro: 'Shortcuts work when you are not typing in a text or number field. Some movement keys depend on the selected view.',
            rows: [
              ['1 / 2 / 3', 'Move / Origo / Grebs.'],
              ['4 / 5 / 6', 'Point / Add Triangle / Add Rectangle.'],
              ['F1 / F2 / F3 / F4', 'Expand or restore the 3D / XY / XZ / ZY view.'],
              ['F6 / F7 / F8', 'Center the XY / XZ / ZY view.'],
              ['W / S', 'Move forward or backward in 3D; pan vertically in 2D.'],
              ['A / D', 'Turn left or right in 3D; pan horizontally in 2D.'],
              ['Shift + W / S', 'Move up or down in 3D.'],
              ['R / F', 'Look up or down in 3D.'],
              ['Arrow Keys', 'Move the current view.'],
              ['Mouse Wheel', 'Zoom the 2D view or move forward/backward in 3D.'],
              ['Esc', 'Release mouse control or leave the active view.'],
              ['T / O / C', 'Jump to Textures / Object List / Clipboard in the right panel.']
            ]
          },
          {
            id: 'workflow',
            title: '12. Basic Workflow',
            intro: 'A simple order for making a map or an object:',
            rows: [
              ['Step 1', 'Click New and choose Map or Object.'],
              ['Step 2', 'Create a group with Add New Object.'],
              ['Step 3', 'Build surfaces with Add Triangle or Add Rectangle.'],
              ['Step 4', 'Select triangles and apply textures.'],
              ['Step 5', 'Adjust positions, sizes, and surface options.'],
              ['Step 6', 'For maps, add lights, beings, and actions. For objects, add animation frames.'],
              ['Step 7', 'Check the result in the 3D view and click Save.']
            ]
          }
        ]

        const infoRowHtml = ([label, description]) => `
          <div class="editor-info-row">
            <div class="editor-info-label">${label}</div>
            <div class="editor-info-description">${description}</div>
          </div>`;

        const infoHtml = `
          <div class="editor-info">
            <h1 class="editor-info-title">TuccMann 3D Editor - User Guide</h1>
            <p class="editor-info-subtitle">A short guide to the editor layout, buttons, and basic use.</p>
            <div class="editor-info-toc">
              ${infoSections.map(section => `<a class="d-block w-100" href="#editor-info-${section.id}">${section.title}</a>`).join('')}
            </div>

            ${infoSections.map(section => `
              <section class="editor-info-section" id="editor-info-${section.id}">
                <h2>${section.title}</h2>
                <p class="editor-info-intro">${section.intro}</p>
                <div class="editor-info-rows">${section.rows.map(infoRowHtml).join('')}</div>
                ${section.note ? `<p class="editor-info-note">${section.note}</p>` : ''}
              </section>
            `).join('')}
          </div>`;

        $("#modal-back").hide()
        $("#modal-content").hide()
        $("#modal-message").html(infoHtml).show()

        $("#modal-bg").show()
        $("#modal-container").show()

        $("#modal-inputdiv").css('visibility', 'hidden')
        return;
      }

      // GAME ACTIONS
      if (mode == 'gameactions') {
        $("#modal-back").hide()
        $("#modal-content").hide()

        clone.gameActionsListMaker()

        $("#modal-bg").show()
        $("#modal-container").show()

        $("#modal-container .modal-action-button").html('save actions').prop('disabled', false).show()

        $("#modal-input").hide()
        $("#modal-file").hide()

        // CLOSE ALL ACTION TAB
        $("#modal-close-all-action").trigger('click')

        return;
      }

      // LOAD
      if (mode == 'load') {
        clone.textureDir = []
        const response = await clone.fetchData({ ajax: true, getfiles: true })
        if (response?.files) clone.fileListElementsMake(mode, response.files, false, false)
      }

      // SAVE
      if(mode == 'save') {
        clone.textureDir = []
        const response = await clone.fetchData({ ajax: true, getfiles: true })
        if (response?.files) clone.fileListElementsMake(mode, response.files, true, false)
      }

      // IMPORT
      if(mode == 'import') {
        clone.textureDir = []
        const response = await clone.fetchData({ ajax: true, getfiles: true })
        if (response?.files) clone.fileListElementsMake(mode, response.files, true, false)
      }

      // TEXTURES
      if(mode == 'textures') {
        await clone.textureFunction(mode)
      }

      $("#modal-bg").toggle()
    });

    // MODAL BACK
    $("#modal-back").on('click', async () => {
      if (this.textureDir.length > 0) {
        this.textureDir.pop()
        await clone.textureFunction('textures')
      }      
    });

    // TEXTURE INPUTOK MIATT
    $(document).on('mousedown', "#modal-input", function(e) {
      e.stopPropagation()
    }).on('focus', "#modal-input", function() {
      // console.log("THE INPUT IS FOCUSED");
    });

    $(document).on('click', "#modal-content .list-element span", function() {
      $("#modal-input").val($(this).text())

      $("#modal-container .modal-action-button").attr('data-filename', $(this).text())

      $(".modal-action-button").prop('disabled', false)
      $(".modal-delete-button").prop('disabled', false)
    });

    // ----

    $(document).on('click', "#modal-container", async function(event) {
      if (!$(event.target).closest("#modal-inputdiv").length) {
        event.stopPropagation()
        // remove class
        $("#modal-content .list-element").each(function() {
          $(this).removeClass("list-selected-file")
        });

        let mode = $("#modal-container").attr('data-mode')        
        let buttonText = clone.modalActionButtonText(mode, mode == 'textures' ? true : false)
  
        $("#modal-container .modal-action-button").html(buttonText).prop('disabled', true)
        $("#modal-container .modal-delete-button").prop('disabled', true)
        $('#modal-input').val('')
      }
    });

    $(document).on('click', "#modal-content .list-element", async function(event) {
      if (clone.textureDir.length < 2) {
        event.stopPropagation()
        // remove selected list-element class
        $("#modal-content .list-element").each(function() {
          $(this).removeClass("list-selected-file")
        });
  
        let mode = $("#modal-container").attr('data-mode')
        let isTextures = mode == 'textures' ? true : false;
        
        let filename = $(this).attr('data-filename')

        let ext = ''
        if (isTextures) {
          ext = $("#modal-ext").val()
        } else {
          ext = $(this).attr('data-ext')
        }

        if (filename && ext) {
          $(this).addClass("list-selected-file")
          let buttonText = clone.modalActionButtonText(mode, isTextures)
          $(".modal-action-button").attr('data-original-filename', filename)
          $("#modal-container .modal-action-button").html(buttonText).prop('disabled', false).attr('data-filename', filename).attr('data-ext', ext)
          $("#modal-container .modal-delete-button").prop('disabled', false)
          $('#modal-input').val(filename)
        }
      }
    });

    // DIR DUBBLE CLICK
    $(document).on('dblclick', "#modal-content .list-element", async function() {
      let mode = $(this).attr('data-mode')
      if (mode == 'textures') {
        $('#modal-input').val('')
        let filename = $(this).attr('data-filename')
        clone.textureDir.push(filename)
        await clone.textureFunction(mode)
      }
    });

    $(document).on('mousedown', '.textres-open-close-button', function() {
      clone.texturesOpenCLoseButton = !clone.texturesOpenCLoseButton;    
      if (clone.texturesOpenCLoseButton) {
        $(this).addClass('rotate-icon-90')
        // Kinyitás
        $('#textures-list .texture-parent-name').addClass('open');
      } else {
        $(this).removeClass('rotate-icon-90')
        // Becsukás
        $('#textures-list .texture-parent-name').removeClass('open');
      }
    });

    // AJAX ACTION BUTTON
    $(document).on('click', "#modal-container .modal-action-button", async function() {      
      let mode = $("#modal-container").attr('data-mode')
      let filename = $(this).attr('data-filename')
      
      // AJAX LOAD
      if (mode == 'load' && filename) {
        let ext = $(this).attr('data-ext')
        $("#modal-ext").val(ext)

        // OBJECT RATIO CONTAINER
        ext == 'mtuc'
        ? $("#object-options-container").hide()
        : $("#object-options-container").show()

        const response = await clone.fetchData({ ajax: true, load: true, filename: filename, ext: ext });
        if (response?.data && response?.structure) {
          // clear data
          clone.graph.map = clone.mapVariableReset(ext)
          clone.mouseVariableReset()
          clone.graph.resetCordinates()
          clone.mapMemory = []
          $('.menu-back').removeClass('menu-back-isset').addClass('menu-back-empty')
          // load data
          clone.loadNewBasicData(response, ext)
          // refresh DOM
          clone.refreshFrameSelect()
          clone.refreshAnimationsList()
          clone.refreshLightsList()
          clone.refreshBeingsList()
          clone.refreshObjectList()

          clone.fullRefreshCanvasGraphics()
          $("#filename").html(filename)

          $("#modal-message").html('<div class="text-center text-success">successfully loaded!</div>')
          setTimeout(() => {
            $("#modal-close").trigger('click')
            $('#modal-input').val('')
            $("#modal-message").html('')
            // CENTER CANVASES
            if (ext == 'otuc') clone.centerCanvases()
          }, 500);
        } else if (response?.error) {
          $("#modal-message").html(`<span class="text-center text-warning">${response?.error}</span>`)
        } else {
          $("#modal-message").html(`<span class="text-center text-danger">${response?.error}</span>`)
        }
      }

      // AJAX SAVE AS
      if (mode == 'save' && filename) {
        let save = true;

        let ext = $(this).attr('data-ext') ?? 'otuc'
        $("#modal-ext").val(ext)

        const responseIsset = await clone.fetchData({ ajax: true, issetfile: true, filename, ext: ext }); // console.log(responseIsset)
        if (responseIsset?.[0]) save = (confirm(`File is isset: ${filename} Are you seure ovverrite?`)) ? true : false;
        if (save) {
          let saveMapData = JSON.stringify(clone.getCloneMapData(clone))

          const responseSave = await clone.fetchData({ ajax: true, save: true, filename, ext: ext, mapdata: saveMapData }); // console.log('response:'); console.log(responseSave);
          if (responseSave?.success) {
            $("#modal-message").html(`<div class="text-center text-success">${responseSave?.success}</div>`)            
            $("#filename").html(filename)
            setTimeout(() => {
              $("#modal-close").trigger('click')
              $('#modal-input').val('')
              $("#modal-message").html('')
            }, 1000);
          } else {
            $("#modal-message").html(`<span class="text-center text-danger">${responseSave?.error}</span>`)
          }
        }
      }

      // AJAX IMPORT
      if (mode == 'import' && filename) {
        let ext = $(this).attr('data-ext')       

        const response = await clone.fetchData({ ajax: true, load: true, filename: filename, ext: ext }); // console.log(response)
        if (response?.data && response?.structure) {
          clone.saveMapMemory('save')
          
          let importData = response.data[0]

          let lastIdNumber = Mesh.getInstanceCount() + 1;
          let idMapping = {};

          // ADD NEW ID
          importData.forEach(item => {
            idMapping[item.id] = lastIdNumber++;
          });
          Mesh.setInstanceCount(lastIdNumber)

          importData = importData.map(item => {
            return {
              ...item,
              id: idMapping[item.id],
              parent_id: item.parent_id !== null ? idMapping[item.parent_id] ?? null : null
            };
          });

          const importStructure = clone.getStructureRecursive(response.structure, idMapping)          

          let selectedMapData = clone.map.data[clone.map.aid].find(obj => obj.id == clone.mouse.selectedMeshId)
          let selectedStructureData = clone.findMeshById(clone.map.structure, clone.mouse.selectedMeshId)

          if (selectedMapData && selectedStructureData) {
            importData.forEach(mesh => {
              if (mesh.parent_id === null) {
                mesh.parent_id = selectedMapData.id
              }

              if (mesh.tris) {
                mesh.tris.forEach(tri => {
                  tri.id = Date.now().toString().slice(-5) + '-' + Math.floor(Math.random() * 99999)
                  tri.name = tri.name + '-' + Math.floor(Math.random() * 9)
                  if (tri.locket) delete tri.locket;
                });
              }
            })

            clone.map.data[clone.map.aid].push(...importData)
            selectedStructureData.child.push(...importStructure)

            clone.refreshObjectList(); clone.fullRefreshCanvasGraphics();
  
            $("#modal-message").html('<div class="text-center text-success">successfully imported!</div>')
  
            setTimeout(() => {
              $("#modal-close").click()
              $('#modal-input').val('')
              $("#modal-message").html('')
            }, 500);
          }

        } else if (response?.error) {
          $("#modal-message").html(`<span class="text-center text-warning">${response?.error}</span>`)
        }
      }

      // AJAX TEXTURES
      if (mode == 'textures' && filename) {
        if (clone.textureDir.length == 2) {
          // UPLOAD FILE
          let newFileName = `${clone.listElelmentsLength}_${clone.textureDir[clone.textureDir.length - 1]}.png`;
          if ($('#modal-file').prop('files').length > 0) {
            const file = $('#modal-file').prop('files')[0];
            if (file) {
              const formData = new FormData();
              formData.append('ajax', true);
              formData.append('newfilename', newFileName);
              formData.append('addgetdirs', clone.makeDirStructure());
              formData.append('filedata', file);

              await clone.fetchDataFile(formData).then(response => {                
                if (response?.success) {
                  $('#modal-file').val('')
                  clone.textureFunction('textures')
                } else {
                  $("#modal-message").html(`<span class="text-center text-danger">${response?.error}</span>`)
                  setTimeout(() => { $("#modal-message").html('') }, 4000)
                }
              });
            }
          }
        } else {
          let selectedDir = $("#modal-content .list-selected-file").length > 0 ? true : false;
          if (selectedDir) {
            // RENAME
            let addgetdirs = clone.makeDirStructure()
            let olddirname = $(".modal-action-button").attr("data-original-filename")

            const renameFiles = clone.textureDir.length == 1 ? true : false;

            const checkFile = await clone.fetchData({ ajax: true, addgetdirs: addgetdirs, olddirname: olddirname, renamedirname: filename, renamefiles: renameFiles})
            if (checkFile?.success) {
              $("#modal-input").val('')
              await clone.textureFunction('textures')
            } else {
              $("#modal-message").html(`<span class="text-center text-danger">${checkFile?.error}</span>`)
              setTimeout(() => { $("#modal-message").html('') }, 4000)
            }
  
          } else {
            // NEW DIR
            let addgetdirs = clone.makeDirStructure()
  
            const responseNewDir = await clone.fetchData({ ajax: true, addgetdirs: addgetdirs, newdirname: filename })  
            if (responseNewDir?.success) {
              $("#modal-input").val('')
              await clone.textureFunction(mode)
            } else {
              $("#modal-message").html(`<span class="text-center text-danger">${responseNewDir.error}</span>`)
              setTimeout(() => { $("#modal-message").html(''); }, 4000);
            }
          }
        }
      }
    });

    // SELECTED UPLOAD FILE
    $(document).on('input', "#modal-file", function () {
      let $button = $("#modal-inputdiv .modal-action-button");
      $(this).prop('files').length > 0 ? $button.prop('disabled', false) : $button.prop('disabled', true);
    });

    // DELETE
    $(document).on('click', "#modal-container .modal-delete-button", async () => {
      let mode = $("#modal-container").attr('data-mode')

      if (mode == 'load' || mode == 'save') {
        // DELETE FILE
        let filename = $("#modal-container .modal-action-button").attr('data-filename')
        let ext = $("#modal-container .modal-action-button").attr('data-ext')    

        let trueDelete = false;
        const checkFile = await clone.fetchData({ ajax: true, issetfile: true, filename: filename, ext: ext }); 
        if (checkFile[0]) trueDelete = (confirm(`File is isset: ${filename}.${ext} Are you seure delete?`)) ? true : false;

        if (trueDelete) {
          const responseDelete = await this.fetchData({ ajax: true, delete: true, filename: filename, ext: ext });

          if (responseDelete?.success) {
            let mode = $("#modal-container .modal-action-button").attr('data-mode')

            const response = await this.fetchData({ ajax: true, getfiles: true })
            if (response?.files) this.fileListElementsMake(mode, response.files, true)

            $("#modal-message").html(`<div class="text-center text-success">${responseDelete?.success}</div>`)

            $('#modal-input').val('');
            setTimeout(() => { $("#modal-message").html(''); }, 4000);
          } else {
            $('#modal-input').val('');
            $("#modal-message").html(`<span class="text-center text-danger">${responseDelete?.error}</span>`)
            setTimeout(() => { $("#modal-message").html(''); }, 4000);
          }
        }
      } else if (mode == 'textures') {
        // DELETE DIR
        let deletedirname = $("#modal-container .modal-action-button").attr('data-filename')
        let trueDelete = (confirm(`Are you seure delete the ${deletedirname} directory?`)) ? true : false;
        if (trueDelete) {
          let addgetdirs = clone.makeDirStructure()

          const checkFile = await clone.fetchData({ ajax: true, addgetdirs: addgetdirs, deletedirname: deletedirname });  
          if (checkFile) {
            $("#modal-input").val('')
            await clone.textureFunction('textures')
          }
        }
      }
    });

    $(document).on('input', "#modal-input", function() {
      let value = $(this).val()      
      let actionButton = $("#modal-container .modal-action-button")

      if (value.length > 0) {
        actionButton.attr('data-filename', value).prop('disabled', false)
      } else {
        actionButton.attr('data-filename', null).prop('disabled', true)
      }
    });

    $("#modal-close").on('click', async function() {

      let mode = $("#modal-container").attr('data-mode')

      // RELOAD TEXTURES
      if (mode == 'textures') await clone.loadTextures();

      // RELOAD SELECT VALUES OF ACTION NAMES
      clone.refreshActionSelect()

      $('#modal-input').val(''); $('#modal-file').val('');
      $("#modal-inputdiv").css('visibility', 'visible')
    });

    // DOTS BUTTONS
    $(".dots-buttons").on('click', function() {
      let value = $(this).val()
      let name = $(this).attr('data-name')

      value = (value == 'false') ? true : false;
      $(this).val(value)
      if (value) {
        $(this).text('ON')
        clone.selectedView = name
        clone.views[name].showDots = true
      } else {
        $(this).text('OFF')
        clone.views[name].showDots = false
      }

      clone.fullRefreshCanvasGraphics()
    });

    // GRID BUTTONS
    $(".grid-buttons").on('click', function() {
      let value = $(this).val()
      let name = $(this).attr('data-name')

      value = (value == 'false') ? true : false;
      $(this).val(value)
      if (value) {
        $(this).text('ON')
        clone.selectedView = name
        clone.views[name].showGrid = true
      } else {
        $(this).text('OFF')
        clone.views[name].showGrid = false
      }

      clone.fullRefreshCanvasGraphics()
    });

    // 3D VIEW BUTTONS
    $(".3d-buttons").on('click', function() {
      let value = $(this).val()
      let name = $(this).attr('name')

      value = (value == 'false') ? true : false;
      $(this).val(value)
      clone.graph.options3D[name] = value

      if (value) $(this).text('ON'); else $(this).text('OFF');

      clone.fullRefreshCanvasGraphics()
    });

    $(".3d-buttons[name='realtime']").on('click', function() {
      let value = $(this).val()
      if (value == 'true') value = true; else if (value == 'false') value = false;
      clone.realtimeOptions(value)
    });

    // TOOLBAR BUTTONS
    this.refreshToolbar()

    $(".toolbar-icon").on('click', function() {
      clone.resetModePoint()  

      let mode = $(this).attr('data-mode')
      if (mode == 'exception') {
        clone.mouse.mode = 'move'
        clone.mouse.modePoint = null;
        return;
      }
      if (mode == 'grebs') {
        clone.mouse.mode = 'grebs'
        clone.mouse.modePoint = null;
        return;
      }
      clone.mouse.mode = mode
      if (mode=='point' && (clone.mouse.selectedTri == null || Object.keys(clone.mouse.selectedTri).length == 0)) {
        clone.mouse.mode = 'move'
        clone.mouse.modePoint = null;
        alert('Not selected triangle!')
      }
      clone.refreshToolbar()
    });

    $(".toolbar-icon[data-mode='grebs']").on("contextmenu", function(e) {
      e.preventDefault()
      $(this).removeClass('grebs grebs-reverse')
      clone.options.grebsLast = !clone.options.grebsLast
      clone.options.grebsLast ? $(this).addClass('grebs') : $(this).addClass('grebs-reverse');
      clone.mouse.mode = 'grebs'
      clone.mouse.modePoint = null;
      return;
    });

    // RESET TRIANGLE SIDE
    $("#add-new-tri.toolbar-icon").on('contextmenu', function(event) {
      event.preventDefault()
      clone.newTriSide = true
      $("#add-new-tri.toolbar-icon").removeClass('add-triangle-1 add-triangle-2').addClass('add-triangle-1')
    });

    // MASH NAME MODIFY
    $("#selected-mesh-name").on('input', function() {
      clearTimeout(clone.inputTimeout)

      clone.inputTimeout = setTimeout(() => {
        let selectedMesh = clone.map.data[clone.map.aid].find(mesh => mesh.id == clone.mouse.selectedMeshId)
        if (selectedMesh) {
          let value = $(this).val().toUpperCase()
          selectedMesh.name = value; $(this).val(value);
          $("#object-list").find(`[data-id='${selectedMesh.id}']`).text(selectedMesh.name)
          clone.refreshObjectList(); clone.fullRefreshCanvasGraphics();
        }        
      }, 100);
    })

    // MASH TEXT MODIFY
    $("#selected-mesh-text").on('input', function() {
      clearTimeout(clone.inputTimeout)
      clone.inputTimeout = setTimeout(() => {
        let selectedMesh = clone.map.data[clone.map.aid].find(mesh => mesh.id == clone.mouse.selectedMeshId)
        if (selectedMesh) {
          let value = $(this).val()
          selectedMesh.text = value
          $(this).val(value)
          clone.refreshObjectList();
        }
      }, 100);
    })

		$("#selected-animation-name").on('input mousedown', function() {
      if (clone.mouse.selectedAnimationIndex != null) {
        $(this).prop('disabled', false)
        const value = $(this).val().toUpperCase()
        $(this).val(value)
        if (clone.map.animations?.[clone.mouse.selectedAnimationIndex]?.[0] !== undefined) clone.map.animations[clone.mouse.selectedAnimationIndex][0] = value;
      } else {
        $(this).prop('disabled', true)
      }
      clone.refreshAnimationsList()
    })

    // TRIANGLE NAME MODIFY
    $("#selected-tri-name").on('input', function() {
      // console.log($(this).val())
      clone.mouse.selectedTri.name = $(this).val()
      $("#object-list").find(`[data-id='${clone.mouse.selectedTri.id}']`).text(clone.mouse.selectedTri.name)
    })

    $("#text-ratio-u").on('input', function() {
      clone.textureRatioU = parseFloat($(this).val())
      clone.resetMouseAddTri(); clone.resetMouseAddRec();
    });

    $("#text-ratio-v").on('input', function() {
      clone.textureRatioV = parseFloat($(this).val())
      clone.resetMouseAddTri(); clone.resetMouseAddRec();
    });

    /////////////////////////////////////
    // CANVAS ViewWindow event listeners
    Object.entries(this.views).forEach(([name, value]) => {

      // ratio
      $(`input[name='ratio'][data-name='${name}']`).on('input', () => {
        let ratioInputValue = parseInt($(`input[name='ratio'][data-name='${name}']`).val())

        if (ratioInputValue < 1) ratioInputValue = 1;
        else if (ratioInputValue > 5000) {
          ratioInputValue = 5000;
          $(`input[name='ratio'][data-name='${name}']`).val(ratioInputValue)
        }

        this.views[name].ratio = ratioInputValue

        this.selectedView = name
        this.fullRefreshCanvasGraphics()
      });

      // frequent
      $(`select[name='frequent'][data-name='${name}']`).on('input', () => {
        let frequentInputValue = parseInt($(`select[name='frequent'][data-name='${name}']`).val())

        if (frequentInputValue < 1) frequentInputValue = 1;
        else if (frequentInputValue > 640) frequentInputValue = 640;

        this.views[name].frequent = frequentInputValue

        this.selectedView = name
        this.fullRefreshCanvasGraphics()
      });

      ///////////////////////
      // canvas window click
      $(`#${name}`).on('mousedown', async function (event) {
        if (clone.mouse.mode == 'move') $('body').addClass('cursor-move'); 

        clone.selectedView = name
        clone.mouse.isOk = name
        const rect = this.getBoundingClientRect()

        clone.mouse.startX = event.clientX - rect.left // Egér kezdő X
        clone.mouse.startY = event.clientY - rect.top // Egér kezdő Y
        clone.mouse.isMouseDown = true

        //////////////////////
        // MOVE TRIANGLE POINT
        if (clone.mouse.selectedTri != null && clone.mouse.mode == 'point') {
          event.stopPropagation()
          clone.saveMapMemory('save')

          let view = clone.views[name]

          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          if (clone.mouse.modePoint) {
            clone.mouse.modePoint = parseInt(clone.mouse.modePoint)
            clone.mouse.selectedTri.p[clone.mouse.modePoint][view.vX] = pos.vx
            clone.mouse.selectedTri.p[clone.mouse.modePoint][view.vY] = pos.vy

            $(`.${clone.mouse.modePoint}-class`).removeClass('point-border')
            clone.mouse.modePoint = null

            clone.fullRefreshCanvasGraphics();
            return;
          }

          $('body').addClass('cursor-crosshair')

          // POINT TOLERANCE : )
          if (clone.mouse.selectedTri && clone.mouse.selectedTri.p) {
            let tolerance = 0.01
            let findedPoint = clone.mouse.selectedTri.p.find(point =>
                Math.abs(point[view.vX] - pos.vx) <= tolerance &&
                Math.abs(point[view.vY] - pos.vy) <= tolerance
            )
            if (findedPoint) clone.mouse.moveTriPoint = findedPoint
          }
        }

         ///////////////////
        // GREBS MESH
        if (clone.mouse.mode == 'grebs') {
          event.stopPropagation()
          // SELECTED VIEW
          clone.selectedView = name

          let view = clone.views[name]
          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          const findedList = []

          for (let mesh of clone.map.data[clone.map.aid]) {
            const thisStructure = clone.findMeshById(clone.map.structure, mesh.id)
            if (thisStructure.visible === 1) {
              const boundingBox = Mesh.getMeshBoundingBox(mesh)
              if (pos.vx > boundingBox[view.vX].min && pos.vx < boundingBox[view.vX].max &&
                  pos.vy > boundingBox[view.vY].min && pos.vy < boundingBox[view.vY].max)
              {
                findedList.push(thisStructure)
                // break;
              }
            }
          }

          // FIST (OR LAST) VISIBLE FINDING
          const thisStructure = clone.options.grebsLast ? findedList.reverse()[0] : findedList[0];
          if (thisStructure) {
            await clone.recursiveVisibleChangeClosest(thisStructure)
  
            clone.refreshObjectList()
            clone.fullRefreshCanvasGraphics()
            $(document).find("#object-list").find(`li[data-id='${thisStructure.id}']`).trigger('click')
  
            const $list = $("#object-list")
            const $target = $list.find(`li[data-id='${thisStructure.id}']`)
  
            $target.trigger('click')
  
            $list.animate({
              scrollTop: $list.scrollTop() + $target.position().top
            }, 300)
          }
        }

        ///////////////////
        // MOVE ORIGO POINT
        if (clone.mouse.selectedBeingId && clone.mouse.mode == 'origo') {
          // BEING MOVE
          event.stopPropagation()
          clone.saveMapMemory('save')

          let view = clone.views[name]
          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.mouse.selectedBeingData.p[view.vX] = pos.vx
          clone.mouse.selectedBeingData.p[view.vY] = pos.vy
          clone.refreshBeingDataDOM(clone.mouse.selectedBeingData)
          clone.fullRefreshCanvasGraphics()

        } else if (clone.mouse.selectedLightId && clone.mouse.mode == 'origo') {
          // LIGHT MOVE
          event.stopPropagation()
          clone.saveMapMemory('save')

          let view = clone.views[name]
          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.mouse.selectedLightData.p[view.vX] = pos.vx
          clone.mouse.selectedLightData.p[view.vY] = pos.vy

          clone.fullRefreshCanvasGraphics()

        } else if (clone.mouse.mode == 'origo') {
          // ORIGO MOVE
          event.stopPropagation()
          clone.saveMapMemory('save')

          let view = clone.views[name]

          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.options.origo[view.vX] = pos.vx
          clone.options.origo[view.vY] = pos.vy

          clone.fullRefreshCanvasGraphics();
        }

        ////////////////
        // ADD TRI MODE
        if (clone.mouse.addTri.mode) {
          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.mouse.addTri.cords[clone.mouse.addTri.count][clone.views[name].vX] = pos.vx
          clone.mouse.addTri.cords[clone.mouse.addTri.count][clone.views[name].vY] = pos.vy

          // Count clicked cordinate points
          if (clone.mouse.addTri.count == 2) {
            if ((clone.mouse.addTri.cords[0][clone.views[name].vX] == clone.mouse.addTri.cords[1][clone.views[name].vX] && clone.mouse.addTri.cords[1][clone.views[name].vX] == clone.mouse.addTri.cords[2][clone.views[name].vX])
            || (clone.mouse.addTri.cords[0][clone.views[name].vY] == clone.mouse.addTri.cords[1][clone.views[name].vY] && clone.mouse.addTri.cords[1][clone.views[name].vY] == clone.mouse.addTri.cords[2][clone.views[name].vY])) {
              // Adding error
              clone.resetMouseAddTri()
              alert('Adding error!')
            } else {
              // Add triangle
              clone.saveMapMemory('save')

              let selectedMash = clone.map.data[clone.map.aid].find(data => data.id == clone.mouse.selectedMeshId)

              if (selectedMash) {
                let t1, t2, t3 = null
                if (clone.newTriSide) {
                  // 1
                  t1 = new Vec2D(0, 0)   // left up
                  t2 = new Vec2D(1, 0)   // right up
                  t3 = new Vec2D(0, 1)   // left down
                } else {
                  // 2
                  t1 = new Vec2D(1, 0)   // right up
                  t2 = new Vec2D(1, 1)   // right down
                  t3 = new Vec2D(0, 1)   // left down
                }

                clone.newTriSide = !clone.newTriSide
                
                $("#add-new-tri.toolbar-icon").removeClass('add-triangle-1 add-triangle-2')
                clone.newTriSide ? $("#add-new-tri.toolbar-icon").addClass('add-triangle-1') : $("#add-new-tri.toolbar-icon").addClass('add-triangle-2');

                let newTriangleName = 'Tri-New-' + Math.floor(Math.random()*99999)

                selectedMash.tris.unshift(
                  new Triangle(new Vec3D(clone.mouse.addTri.cords[0].x, clone.mouse.addTri.cords[0].y, clone.mouse.addTri.cords[0].z), new Vec3D(clone.mouse.addTri.cords[1].x, clone.mouse.addTri.cords[1].y, clone.mouse.addTri.cords[1].z), new Vec3D(clone.mouse.addTri.cords[2].x, clone.mouse.addTri.cords[2].y, clone.mouse.addTri.cords[2].z),
                  t1, t2, t3,
                  undefined, [255, 200, 40, 1], false, newTriangleName)
                )
              }
            }
            clone.resetMouseAddTri()
            clone.refreshObjectList(); clone.fullRefreshCanvasGraphics();
          } else {
            clone.mouse.addTri.count++
          }
        }

        /////////////////////
        // ADD RECTANGLE MODE
        if (clone.mouse.addRec.mode) {
          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.mouse.addRec.cords[clone.mouse.addRec.count][clone.views[name].vX] = pos.vx
          clone.mouse.addRec.cords[clone.mouse.addRec.count][clone.views[name].vY] = pos.vy

          // Count clicked cordinate points
          if (clone.mouse.addRec.count == 1) {
            if ((clone.mouse.addRec.cords[0][clone.views[name].vX] == clone.mouse.addRec.cords[1][clone.views[name].vX])
            || (clone.mouse.addRec.cords[0][clone.views[name].vY] == clone.mouse.addRec.cords[1][clone.views[name].vY])) {
              // Adding error
              clone.resetMouseAddRec()
              alert('Error!')
            } else {
              // Add rectangle
              clone.saveMapMemory('save')

              let selectedMash = clone.map.data[clone.map.aid].find(data => data.id == clone.mouse.selectedMeshId)

              if (selectedMash) {
                let p1 = clone.mouse.addRec.cords[0]; let p2 = clone.mouse.addRec.cords[1]
                let vX = clone.views[clone.selectedView].vX; let vY = clone.views[clone.selectedView].vY;

                // add triangle 1.
                let t1_0 = { x: 0, y: 0, z: 0 }; let t1_1 = { x: 0, y: 0, z: 0 }; let t1_2 = { x: 0, y: 0, z: 0 };
                t1_0[vX] = p1[vX]; t1_0[vY] = p2[vY]; t1_1[vX] = p2[vX]; t1_1[vY] = p2[vY]; t1_2[vX] = p2[vX]; t1_2[vY] = p1[vY];

                let ta1 = new Vec2D(1 - clone.mouse.addRec.texture1[0].v, 1 - clone.mouse.addRec.texture1[0].u);
                let ta2 = new Vec2D(1 - clone.mouse.addRec.texture1[1].v, 1 - clone.mouse.addRec.texture1[1].u);
                let ta3 = new Vec2D(1 - clone.mouse.addRec.texture1[2].v, 1 - clone.mouse.addRec.texture1[2].u);
                
                let newTriangleName = 'Rec-New-A-' + Math.floor(Math.random()*99999)
                let newTri1 = new Triangle(new Vec3D(t1_0.x, t1_0.y, t1_0.z), new Vec3D(t1_1.x, t1_1.y, t1_1.z), new Vec3D(t1_2.x, t1_2.y, t1_2.z), ta1, ta2, ta3, undefined, [255, 200, 40, 1], false, newTriangleName)

                // add triangle 2.
                let t2_0 = { x: 0, y: 0, z: 0 }; let t2_1 = { x: 0, y: 0, z: 0 }; let t2_2 = { x: 0, y: 0, z: 0 };
                t2_0[vX] = p1[vX]; t2_0[vY] = p2[vY]; t2_1[vX] = p2[vX]; t2_1[vY] = p1[vY]; t2_2[vX] = p1[vX]; t2_2[vY] = p1[vY];

                let tb1 = new Vec2D(1 - clone.mouse.addRec.texture2[0].v, 1 - clone.mouse.addRec.texture2[0].u);
                let tb2 = new Vec2D(1 - clone.mouse.addRec.texture2[1].v, 1 - clone.mouse.addRec.texture2[1].u);
                let tb3 = new Vec2D(1 - clone.mouse.addRec.texture2[2].v, 1 - clone.mouse.addRec.texture2[2].u);

                let newTriangleName2 = 'Rec-New-B-' + Math.floor(Math.random()*99999)
                
                let newTri2 = new Triangle(new Vec3D(t2_0.x, t2_0.y, t2_0.z), new Vec3D(t2_1.x, t2_1.y, t2_1.z), new Vec3D(t2_2.x, t2_2.y, t2_2.z), tb1, tb2, tb3, undefined, [255, 200, 40, 1], false, newTriangleName2)

                newTri1.locket = newTri2.id
                newTri2.locket = newTri1.id
                selectedMash.tris.unshift(newTri2)
                selectedMash.tris.unshift(newTri1)

                clone.mouse.selectedTri = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == newTri1.id)
                clone.mouse.selectedLock = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == newTri2.id)

                clone.resetMouseAddRec()
                clone.refreshObjectList(); clone.fullRefreshCanvasGraphics();

                setTimeout(() => {
                  $(`li.tri-list[data-id='${newTri1.id}']`).trigger('click');
                }, 100);
              }
            }
            clone.resetMouseAddRec()
            clone.refreshObjectList(); clone.fullRefreshCanvasGraphics();
          } else {
            clone.mouse.addRec.count++
          }
        }
      });

      $(`#${name}`).on('mouseup', function (event) {
        $('body').removeClass('cursor-crosshair')
        $('body').removeClass('cursor-move')

        // MOVE TRI POINT ENDING
        if (clone.mouse.selectedTri != null && clone.mouse.mode == 'point' && clone.mouse.moveTriPoint) {
          let view = clone.views[name]

          const rect = this.getBoundingClientRect()
          let pos = clone.getMousePosition(clone, event, rect, name)

          clone.mouse.moveTriPoint[view.vX] = pos.vx
          clone.mouse.moveTriPoint[view.vY] = pos.vy
          clone.fullRefreshCanvasGraphics()

          clone.mouse.moveTriPoint = null
        }

        // MOUSE MODE: MOVE
        if (clone.mouse.mode == 'move') {
          const rect = this.getBoundingClientRect()
          clone.mouse.endX = event.clientX - rect.left
          clone.mouse.endY = event.clientY - rect.top
          clone.mouse.isMouseDown = false
  
          // Koordináták eltolásának számítása
          const deltaX = clone.mouse.endX - clone.mouse.startX;
          const deltaY = clone.mouse.endY - clone.mouse.startY;
          // console.log(`Mouse moved: ΔX=${deltaX}, ΔY=${deltaY}`)
  
          clone.views[name].posX -= deltaX
          clone.views[name].posY -= deltaY
  
          clone.fullRefreshCanvasGraphics()
        }
      });

      // RESET SCREEN-CANVAS PLAYER LAST SAVE POSITION
      $(document).on('click', "[class='reset-center-button'][data-name='screen-canvas']", () => {
        this.graph.vCamera.x = this.graph.playerPos.x
        this.graph.vCamera.y = this.graph.playerPos.y
        this.graph.vCamera.z = this.graph.playerPos.z
        this.graph.fYaw = this.graph.playerPos.fYaw
        this.graph.fXaw = this.graph.playerPos.fXaw      
        this.fullRefreshCanvasGraphics()
      });

      // SAVE SCREEN-CANVAS PLAYER POSITION
      $(document).on('click', "#save-player-position", () => {
        if (this.map.player) {
          this.map.player.fXaw = parseFloat(this.graph.fXaw.toFixed(2))
          this.map.player.fYaw = parseFloat(this.graph.fYaw.toFixed(2))
          this.map.player.x = parseFloat(this.graph.vCamera.x.toFixed(2))
          this.map.player.y = parseFloat(this.graph.vCamera.y.toFixed(2))
          this.map.player.z = parseFloat(this.graph.vCamera.z.toFixed(2))
  
          $("input[name='player-x']").val(this.map.player.x)
          $("input[name='player-y']").val(this.map.player.y)
          $("input[name='player-z']").val(this.map.player.z)
          $("input[name='player-fXaw']").val(this.map.player.fXaw)
          $("input[name='player-fYaw']").val(this.map.player.fYaw)
  
          this.fullRefreshCanvasGraphics()
        }
      });

      // reset views clicks
      $(`[class='reset-center-button'][data-name='${name}']`).on('click', function (event) {
        let name = $(this).attr('data-name')
        if (name == 'screen-canvas') return;
        // only axis canvas
        const view = clone.views[name]
        const canvas = view.canvas

        view.posX = (canvas.width / 2) - clone.options.origo[view.vX] * view.ratio
        view.posY = (canvas.height / 2) - clone.options.origo[view.vY] * view.ratio

        clone.fullRefreshCanvasGraphics()
      });
    });

    // Reset view-screen
    $(`[class='reset-center-button'][data-name='screen-canvas']`).on('click', function () {
      clone.graph.vCamera.x = 0; clone.graph.vCamera.y = 0; clone.graph.vCamera.z = 0;
      clone.graph.fYaw = 0; clone.graph.fXaw = 0;

      clone.fullRefreshCanvasGraphics()
    });

    // Add new Triangle
    $(document).on('click', '#add-new-tri', () => {
      $('#add-new-tri').removeClass('green2')

      if (this.mouse.selectedMeshId) {
        //remove selected triangle
        this.mouse.selectedTri = null
        $('#object-list').find('.list-triangle-selected').removeClass('list-triangle-selected')
        $('#object-list').find('.list-triangle-locket').removeClass('list-triangle-locket')
        $('#selected-tri-container').hide()
        clone.fullRefreshCanvasGraphics()

        if (this.mouse.addTri.mode == false) {
          this.mouse.addTri.mode = true

          $('#add-new-tri').addClass('green2')
          this.resetMouseAddRec()
        } else {
          console.log('reseting add trialgle...')
          this.resetMouseAddTri()
        }
      } else alert('Not selected Mesh!')
    });

    // Add new Rectangle
    $(document).on('click', '#add-new-rec', () => {
      $('#add-new-rec').removeClass('green2')
      if (this.mouse.selectedMeshId) {
        //remove selected triangle
        this.mouse.selectedTri = null
        $('#object-list').find('.list-triangle-selected').removeClass('list-triangle-selected')
        $('#object-list').find('.list-triangle-locket').removeClass('list-triangle-locket')
        $('#selected-tri-container').hide()
        clone.fullRefreshCanvasGraphics()
        
        if (this.mouse.addRec.mode == false) {
          this.mouse.addRec.mode = true
          $('#add-new-rec').addClass('green2')
          this.resetMouseAddTri()
        } else {
          // console.log('reset add rectangle....')
          this.mouse.addRec.mode = false
          this.resetMouseAddRec()
        }
      } else alert('Not selected Mesh!')
    });

    $(document).on('click', '.size-number-box', function() {
      let mode = $(this).attr('data-mode')
      let number = $(this).attr('data-number')
      $(`input[name='move-size'][data-mode='${mode}']`).val(number)
    });

    // RATIO AUTO BUTTON
    $(document).on('click', '.ratio-buttons', function() {
      let ratio = $(this).attr('data-ratio')
      let name = $(this).attr('data-name')
      if (name && ratio) {
        $(this).closest('.top-screen-options').find(`input[name='ratio'][data-name='${name}']`).val(ratio).trigger('input')
        $(this).closest('.top-screen-options').find(`.reset-center-button[data-name='${name}']`).trigger('click')
      }
    });

    // WORLD GRID UNIT
    $(document).on('click', '.data-grid-value', function() {
      let worldUnit = $(this).attr('data-worldunit')
      $(`input[name='move-size'][data-mode='mesh']`).val(worldUnit)
      $(`input[name='move-size'][data-mode='rectangle']`).val(worldUnit)
    });

    // GET WORLD GRID UNIT
    $(document).on('click', '.get-grid-size', function() {
      let mode = $(this).attr('data-mode')
      let halfSize = $(this).attr('data-half-size') === 'true';

      if (clone.selectedView && clone.selectedView != 'screen-canvas') {
        $(this).addClass('bg-success')
        let worldUnit = parseFloat($(`span.data-grid-value[data-name='${clone.selectedView}']`).attr('data-worldunit'))
        $(`input[name='move-size'][data-mode='${mode}']`).val(halfSize ? worldUnit / 2 : worldUnit)
      } else $(this).addClass('bg-danger');

      setTimeout(() => {
        $(this).removeClass('bg-success').removeClass('bg-danger')
      }, 200);
    });

    // WORLD GRID MULTI
    $(document).on('click', '.get-grid-multi', function() {
      let mode = $(this).attr('data-mode')
      let size = $(this).attr('data-multi-size')

      if (clone.selectedView) {
        $(this).addClass('bg-success')
        let worldUnit = parseFloat($(`span.data-grid-value[data-name='${clone.selectedView}']`).attr('data-worldunit'))
        $(`input[name='move-size'][data-mode='${mode}']`).val(parseInt(size) * parseFloat(worldUnit))
      } else $(this).addClass('bg-danger');

      setTimeout(() => {
        $(this).removeClass('bg-success').removeClass('bg-danger')
      }, 200);
    });

    // TEXTURE POSITIONS
    $(document).on('click', '.texture-positions', function() {
      let mode = $(this).attr('data-position-mode')

      if (clone.mouse.selectedTri && clone.mouse.selectedLock) {
        clone.saveMapMemory('save')

        let sTri = clone.mouse.selectedTri
        let sLock = clone.mouse.selectedLock

        const rU = clone.textureRatioU
        const rV = clone.textureRatioV

        $(this).addClass('bg-success')

        switch (mode) {
          case 't1':
            sTri.t[0].u = 0; sTri.t[0].v = rV; sTri.t[1].u = rU; sTri.t[1].v = rV; sTri.t[2].u = rU; sTri.t[2].v = 0;
            sLock.t[0].u = 0; sLock.t[0].v = rV; sLock.t[1].u = rU; sLock.t[1].v = 0; sLock.t[2].u = 0; sLock.t[2].v = 0;
            break;
          case 't2':
            sTri.t[0].u = 0; sTri.t[0].v = rV; sTri.t[1].u = rU; sTri.t[1].v = 0; sTri.t[2].u = rU; sTri.t[2].v = rV;
            sLock.t[0].u = 0; sLock.t[0].v = 0; sLock.t[1].u = rU; sLock.t[1].v = 0; sLock.t[2].u = 0; sLock.t[2].v = rV;
            break;
          case 't3':
            sTri.t[0].u = 0; sTri.t[0].v = 0; sTri.t[1].u = rU; sTri.t[1].v = rV; sTri.t[2].u = rU; sTri.t[2].v = 0;
            sLock.t[0].u = 0; sLock.t[0].v = rV; sLock.t[1].u = rU; sLock.t[1].v = rV; sLock.t[2].u = 0; sLock.t[2].v = 0;
            break;
          case 't4':
            sTri.t[0].u = 0; sTri.t[0].v = rV; sTri.t[1].u = rU; sTri.t[1].v = 0; sTri.t[2].u = 0; sTri.t[2].v = 0;
            sLock.t[0].u = 0; sLock.t[0].v = rV; sLock.t[1].u = rU; sLock.t[1].v = rV; sLock.t[2].u = rU; sLock.t[2].v = 0;
            break;
            case 't5':
              sTri.t[0].u = 0;   sTri.t[0].v = 0; sTri.t[1].u = rU;  sTri.t[1].v = 0; sTri.t[2].u = 0;   sTri.t[2].v = rV;
              sLock.t[0].u = rU; sLock.t[0].v = rV; sLock.t[1].u = 0;  sLock.t[1].v = rV; sLock.t[2].u = rU; sLock.t[2].v = 0;
            break;
            case 't6':
              sTri.t[0].u = rU;  sTri.t[0].v = rV; sTri.t[1].u = 0;   sTri.t[1].v = rV; sTri.t[2].u = rU;  sTri.t[2].v = 0;
              sLock.t[0].u = 0;  sLock.t[0].v = 0; sLock.t[1].u = rU; sLock.t[1].v = 0; sLock.t[2].u = 0;  sLock.t[2].v = rV;
            break;
            case 't7':
              sTri.t[0].u = 0;   sTri.t[0].v = 0; sTri.t[1].u = rU;  sTri.t[1].v = rV; sTri.t[2].u = 0;   sTri.t[2].v = rV;
              sLock.t[0].u = rU; sLock.t[0].v = 0; sLock.t[1].u = rU; sLock.t[1].v = rV; sLock.t[2].u = 0;  sLock.t[2].v = 0;
            break;
            case 't8':
              sTri.t[0].u = rU;  sTri.t[0].v = 0; sTri.t[1].u = rU;  sTri.t[1].v = rV; sTri.t[2].u = 0;   sTri.t[2].v = 0;
              sLock.t[0].u = 0;  sLock.t[0].v = rV; sLock.t[1].u = 0;  sLock.t[1].v = 0; sLock.t[2].u = rU; sLock.t[2].v = rV;
            break
          default:
            console.log(mode)
          break;
        }

        clone.fullRefreshCanvasGraphics()
                
      } else $(this).addClass('bg-danger');

      setTimeout(() => {
        $(this).removeClass('bg-success').removeClass('bg-danger')
      }, 200);
    });

    // INVERT NORMAL
    $(document).on('click', '.invert-normal', () => {
      if (this.mouse.selectedTri && this.mouse.selectedLock) {
        const thisIs = $(event.currentTarget)
        this.saveMapMemory('save')

        let t1 = this.mouse.selectedTri.p[1]; let t2 = this.mouse.selectedTri.p[2];
        this.mouse.selectedTri.p[1] = t2; this.mouse.selectedTri.p[2] = t1;

        let l1 = this.mouse.selectedLock.p[1]; let l2 = this.mouse.selectedLock.p[2];
        this.mouse.selectedLock.p[1] = l2; this.mouse.selectedLock.p[2] = l1;

        clone.fullRefreshCanvasGraphics()

        thisIs.addClass('bg-success')
        setTimeout(() => {
          thisIs.removeClass('bg-success')
        }, 200);
      }
    });

    // MOVE POINTS
    $(document).on('click', '.move-points', (event) => {
      if (this.mouse.selectedTri && this.mouse.selectedLock) {
        const thisIs = $(event.currentTarget)
        // this.saveMapMemory('save')
        const mode = thisIs.attr('data-move-mode')

        if (mode == 'triangle') {
          this.saveMapMemory('save')
          let save = this.mouse.selectedTri.p[0]
          this.mouse.selectedTri.p[0] = this.mouse.selectedTri.p[1]
          this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[2]
          this.mouse.selectedTri.p[2] = save

        } else if (mode == 'locket') {
          this.saveMapMemory('save')
          let save = this.mouse.selectedLock.p[0]
          this.mouse.selectedLock.p[0] = this.mouse.selectedLock.p[1]
          this.mouse.selectedLock.p[1] = this.mouse.selectedLock.p[2]
          this.mouse.selectedLock.p[2] = save
        }

        clone.fullRefreshCanvasGraphics()

        thisIs.addClass('bg-success')
        setTimeout(() => {
          thisIs.removeClass('bg-success')
        }, 200);
      }
    });

    $(document).on('click', '.clipboard-button', (event) => {
      const type = $(event.currentTarget).attr('data-type')
      if (type != 'insert' && type != 'insertdel') return;

      if (this.mouse.selectedMeshId) {
        // FUNCTIONS
        function newIdWidthTris(mesh) {
          const copied = mesh.tris.map(tri => {
            const clone = structuredClone(tri)
            clone.id = Date.now().toString().slice(-5) + '-' + Math.floor(Math.random() * 99999)
            return clone
          })
          return copied;
        }

        let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == this.mouse.selectedMeshId)
        let mapStructureSelected = clone.findMeshById(clone.map.structure, this.mouse.selectedMeshId)       

        mapStructureSelected.status = 1; mapStructureSelected.visible = true;

        if (Array.isArray(this.clipboardMemory.tris) && this.clipboardMemory.tris.length > 0) {  
          const copied = newIdWidthTris(this.clipboardMemory)
          mapDataSelected.tris.push(...copied)

          if (type == 'insertdel') this.clipboardMemory.tris = [];
        }

        if (Array.isArray(this.clipboardMemory.meshs) && this.clipboardMemory.meshs.length > 0) {
          this.clipboardMemory.meshs.forEach(mesh => {
            // NEW ID
            const newId = Mesh.getInstanceCount() + 1;
            Mesh.setInstanceCount(newId)
            // MESH CLONE
            const meshClone = structuredClone(mesh)
            // ADD MAPDATA
            meshClone.id = newId
            meshClone.parent_id = mapDataSelected.id
            if (meshClone.tris) meshClone.tris = newIdWidthTris(mesh);
            this.map.data[this.map.aid].push(meshClone)
            // ADD STRUCTURE
            let newMesh = {
              id: newId,
              status: 1,
              visible: true,
              child: []
            }
            mapStructureSelected.child.push(newMesh)
          });

          if (type == 'insertdel') {
            this.clipboardMemory.meshs = []
          }
        }

        localStorage.setItem('clipboardMemory',  JSON.stringify(this.clipboardMemory))

        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()

      } else alert('Not selected Mesh!');
    });

    $(document).on('click', '#clipboard-reset', function () {
      clone.clipboardMemory.meshs = []
      clone.clipboardMemory.tris = []
      localStorage.setItem('clipboardMemory',  JSON.stringify(this.clipboardMemory))

      $("#clipboard-content").html('')
      $("#clipboard-container").hide()

      clone.refreshClipboard()
      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // Mouse wheel Zoom
    $(document).on('mousewheel', async (event) => {
      if (this.selectedView) {
        let isHover = $("#container-screens").is(":hover");
        if (isHover) {
          if (this.selectedView == 'screen-canvas') {
            let vForward = new Vec3D()
            vForward = this.graph.vector_Mul(this.graph.vLookDir, this.options.moveScale)
            this.graph.vCamera = (event.originalEvent.wheelDelta > 0) ? this.graph.vector_Add(this.graph.vCamera, vForward) : this.graph.vector_Sub(this.graph.vCamera, vForward);
          } else {
            try {
              await (() => {
                return new Promise((resolve, reject) => {
                  let element = $(`input[name='ratio'][data-name='${this.selectedView}']`)
                  let ratioValue = element.val()

                  let mod = ratioValue > 140
                  ? event.originalEvent.wheelDelta > 0 ? 120 : -120
                  : event.originalEvent.wheelDelta > 0 ? 10 : -10;

                  let modifyNum = parseInt(ratioValue) + mod

                  if (modifyNum > 5000) modifyNum = 5000;
                  if (modifyNum < 20) modifyNum = 20;

                  element.val(modifyNum)
                  element.trigger('input')

                  // $(`.reset-center-button[data-name='${this.selectedView}']`).trigger('click');

                  resolve("Kész az eredmény")
                })
              })()
            } catch (error) {
              console.log("Hiba történt:", error)
            }
          }
        }
        clone.fullRefreshCanvasGraphics()
      }
    });
    
    // SCROLL WINDOW SPEED
    const ids = ['light-list', 'beings-list'] // 'object-list'
    $.each(ids, function(_, id) {
      $(`#${id}`).on('wheel', function(e) {
        e.preventDefault()
        $(this).scrollTop($(this).scrollTop() + (e.originalEvent.deltaY > 0 ? 25 : -25))
      })
    })

    // MOVE MASH AND TRIANGLE
    $(".grid-item.arrow").on('click', function () {
      let mode = $(this).attr('data-mode')      
      if (clone.selectedView != null && clone.selectedView != 'screen-canvas') {
        
        if ((mode == 'mesh' && clone.mouse.selectedMeshId && !clone.mouse.selectedTri) ||
            (mode == 'rectangle' && clone.mouse.selectedTri?.id && clone.mouse.selectedLock?.id)) {

          clone.saveMapMemory('save')

          const type = $(this).attr("data-type")
          const moveSize = $(`input[name='move-size'][data-mode='${mode}']`).val()
          const angleSize = $(`input[name='angle-size'][data-mode='${mode}']`).val()
          const directionX = parseInt($(this).attr("data-direction-x"))
          const directionY = parseInt($(this).attr("data-direction-y"))
          const directionSign = parseInt($(this).attr("data-direction-sign"))
          const axis = $(this).attr("data-axis") 

          let transformData = {
            type: type,
            movesize: parseFloat(moveSize),
            anglesize:  parseFloat(angleSize),
            axisx: clone.views[clone.selectedView].vX,
            axisy: clone.views[clone.selectedView].vY,
            directionx: directionX,
            directiony: directionY,
            directionsign: directionSign,
            axis: axis,
          }

          if (mode == 'mesh') {
            let selectedMesh = clone.findMeshById(clone.map.structure, clone.mouse.selectedMeshId)
            if (selectedMesh) clone.recursiveTransform(mode, selectedMesh, transformData)
          }

          if (mode == 'rectangle') clone.recursiveTransform(mode, null, transformData);

        }
      } else alert('Not selected view window!');

      if (mode == 'rectangle') {
        //
      }
    });

    // BACK
    $(".grid-item.backtrigger").on('click', function () {
      $(".menu-text-border.menu-back").trigger('click')
    });

    $("select[name='line-color']").on('input', function () {
      if (clone.mouse.selectedMeshId) {
        let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == clone.mouse.selectedMeshId)
        if (mapDataSelected) {
          const lineColor = $(this).val()
          clone.recursiveColorChange(mapDataSelected, lineColor)
          clone.fullRefreshCanvasGraphics()
        }
      }
    });

    $("select[name='mesh-pervious']").on('input', function () {
      if (clone.mouse.selectedMeshId) {
        let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == clone.mouse.selectedMeshId)
        if (mapDataSelected) {
          const perviousValue = $(this).val()
          mapDataSelected.pervious = perviousValue === 'true' ? true : false;
          clone.fullRefreshCanvasGraphics()
        }
      }
    });

    $("select[name='mesh-active']").on('input', function () {
      if (clone.mouse.selectedMeshId) {
        let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == clone.mouse.selectedMeshId)
        if (mapDataSelected) {
          const activeValue = $(this).val()
          mapDataSelected.active = activeValue === 'true' ? true : false;
          clone.fullRefreshCanvasGraphics()
        }
      }
    });

    ///////////////
    // HTML inputs
    let triangeInputs = [
      'tri-p1-X', 'tri-p1-Y', 'tri-p1-Z', 'tri-t1-U', 'tri-t1-V',
      'tri-p2-X', 'tri-p2-Y', 'tri-p2-Z', 'tri-t2-U', 'tri-t2-V',
      'tri-p3-X', 'tri-p3-Y', 'tri-p3-Z', 'tri-t3-U', 'tri-t3-V',
    ]

    triangeInputs.forEach(name => {
      $(`input[name='${name}']`).on('keydown', function () {
        $(this).data('data-before', parseFloat($(this).val()));
      }).on('input', function () {
        let type = $(this).attr('data-type')
        let axis = $(this).attr('data-axis')
        let num = $(this).attr('data-num')

        if (typeof clone.mouse.selectedTri.id !== 'undefined') {
          clone.saveMapMemory('save')
          if (clone.options.uvLocketSwitch) {
            // UV-SWITCH
            for(let n=0;n<3; n++) {
              if (clone.mouse.selectedTri[type][n][axis] == parseInt($(this).data('data-before'))) {
                clone.mouse.selectedTri[type][n][axis] = parseInt($(this).val());
                $(`input[name='tri-${type}${n+1}-${axis.toUpperCase()}']`).val(parseInt($(this).val()))
              }
            }
          } else {
            // NORMAL MODE
            clone.mouse.selectedTri[type][num][axis] = $(this).val()
          }
          clone.fullRefreshCanvasGraphics()
        }
      });
    });

    $(`select[name='tri-normal']`).on('input focus', function () {
      if (typeof clone.mouse.selectedTri.id !== 'undefined') {        
        const raw = $(this).val()
        const value = raw === "true" ? true : raw === "false" ? false : undefined        
        // console.log(value)
        clone.mouse.selectedTri.normal = value
        clone.fullRefreshCanvasGraphics()
      }
    });

    $(`select[name='tri-transparent']`).on('input fucus', function () {
      if (typeof clone.mouse.selectedTri.id !== 'undefined') {
        let value = $(this).val()
        if (typeof value === 'undefined') value = false;
        if (value === 'false') value = false;
        if (value === 'true') value = true;
        // console.log(value)
        clone.mouse.selectedTri.transparent = value
        clone.fullRefreshCanvasGraphics()
      }
    });

    // TEXTURE OPTIONS
    $(`select[name='tri-animate']`).on('input focus', function () {
      if (typeof clone.mouse.selectedTri.id !== 'undefined') {
        let value = $(this).val()
        if (typeof value === 'undefined') value = false;
        if (value === 'false') value = false;
        if (value === 'true') value = true;
        console.log(value)
        clone.mouse.selectedTri.texture.animate = value
        clone.fullRefreshCanvasGraphics()
      }
    });

    $(`input[name='tri-animspeed']`).on('input focus', function () {      
      if (typeof clone.mouse.selectedTri.id !== 'undefined') {
        clone.mouse.selectedTri.texture.animspeed = parseInt($(this).val())
        if(clone.mouse.selectedLock) {          
          clone.mouse.selectedLock.texture.animspeed = parseInt($(this).val())
        }
        clone.fullRefreshCanvasGraphics()
      }
    });

    // move triangle points
    $(`.tri-move-up`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[0]
      this.mouse.selectedTri.p[0] = save
      clone.refreshTriangleDatas()
    });

    $(`.tri-move-down`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[2]
      this.mouse.selectedTri.p[2] = save
      clone.refreshTriangleDatas()
    });

    $(`.tri-all-move`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[0]
      this.mouse.selectedTri.p[0] = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[2]
      this.mouse.selectedTri.p[2] = save
      clone.refreshTriangleDatas()
    });

    // move rectangle points
    $(`.rec-move-up`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[0]
      this.mouse.selectedTri.p[0] = save

      let save2 = this.mouse.selectedLock.p[1]
      this.mouse.selectedLock.p[1] = this.mouse.selectedLock.p[0]
      this.mouse.selectedLock.p[0] = save2
      clone.refreshRectangleDatas()
    });

    $(`.rec-move-down`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[2]
      this.mouse.selectedTri.p[2] = save

      let save2 = this.mouse.selectedLock.p[1]
      this.mouse.selectedLock.p[1] = this.mouse.selectedLock.p[2]
      this.mouse.selectedLock.p[2] = save2
      clone.refreshRectangleDatas()
    });

    $(`.rec-all-move`).on('click', () => {
      this.saveMapMemory('save')
      let save = this.mouse.selectedTri.p[0]
      this.mouse.selectedTri.p[0] = this.mouse.selectedTri.p[1]
      this.mouse.selectedTri.p[1] = this.mouse.selectedTri.p[2]
      this.mouse.selectedTri.p[2] = save

      let save2 = this.mouse.selectedLock.p[0]
      this.mouse.selectedLock.p[0] = this.mouse.selectedLock.p[1]
      this.mouse.selectedLock.p[1] = this.mouse.selectedLock.p[2]
      this.mouse.selectedLock.p[2] = save2
      clone.refreshRectangleDatas()
    });

    // LOCKET
    let locketInputs = [
      'lock-t1-U', 'lock-t1-V', 'lock-t2-U', 'lock-t2-V', 'lock-t3-U', 'lock-t3-V',
      'lock-light', 'lock-texture', 'lock-normal',
    ]

    locketInputs.forEach(name => {
      $(`input[name='${name}']`).on('input', function () {
        let type = $(this).attr('data-type')
        let axis = $(this).attr('data-axis')
        let num = $(this).attr('data-num')

        if (typeof clone.mouse.selectedTri?.id && typeof clone.mouse.selectedLock?.id) {
          // console.log('TRI'); console.log(clone.mouse.selectedTri)
          // console.log('LOCK');console.log(clone.mouse.selectedLock)

          let newValue = parseFloat($(this).val())

          clone.mouse.selectedTri[type][num][axis] = newValue

          if (true) {
            let r = clone.mouse.addRec.r || 1;
            // Az aktuálisan módosított érték frissítése
            clone.mouse.selectedTri[type][num][axis] = parseFloat($(this).val());
  
            // Szinkronizáljuk a lock háromszöget az alábbiak szerint:
            // Feltételezzük, hogy a háromszög csúcspontjai egy tömbben szerepelnek, pl. selectedTri[type] = [p0, p1, p2]
            let tri = clone.mouse.selectedTri[type];
            let lock = clone.mouse.selectedLock[type];
  
            // Frissítés: 
            // Lock háromszög 0. pontja: egyenlő a selectedTri 0. pontjával:
            lock[0].u = tri[0].u;
            lock[0].v = tri[0].v;
  
            // Lock háromszög 1. pontja: egyenlő a selectedTri 2. pontjával:
            lock[1].u = tri[2].u;
            lock[1].v = tri[2].v;
  
            // Lock háromszög 2. pontja: inverz a selectedTri 1. pontjából:
            lock[2].u = r - tri[1].u;
            lock[2].v = r - tri[1].v;
          }

          clone.fullRefreshCanvasGraphics()
        }
      });
    });

    $(`select[name='lock-texture']`).on('input', function () {
      if (typeof clone.mouse.selectedTri.id !== 'undefined' && typeof clone.mouse.selectedLock.id !== 'undefined') {
        clone.mouse.selectedTri.texture = $(this).val()
        clone.mouse.selectedLock.texture = $(this).val()
        clone.fullRefreshCanvasGraphics()
      }
    });

    $(`select[name='lock-normal']`).on('input', function () {
      if (typeof clone.mouse.selectedTri.id !== 'undefined' && typeof clone.mouse.selectedLock.id !== 'undefined') {
        let value = $(this).val() === 'true' ? true : false;
        clone.mouse.selectedTri.normal = value
        clone.mouse.selectedLock.normal = value
        clone.fullRefreshCanvasGraphics()
      }
    });

    $(`input[id='selected-tri-name-1']`).on('input', function (event) {
      event.stopImmediatePropagation()      
      if (typeof clone.mouse.selectedTri.id !== 'undefined' && typeof clone.mouse.selectedLock.id !== 'undefined') {
        clone.mouse.selectedTri.name = $(this).val()
        let triangle = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == clone.mouse.selectedTri.id)
        triangle.name = $(this).val()
        $(document).find("#object-list").find(`li[data-id='${clone.mouse.selectedTri.id}']`).html($(this).val())
      }
    });

    $(`input[id='selected-tri-name-2']`).on('input', function (event) {
      event.stopImmediatePropagation()
      console.log($(this).val())

      if (typeof clone.mouse.selectedLock.id !== 'undefined') {
        clone.mouse.selectedLock.name = $(this).val()
        
        let triangle = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == clone.mouse.selectedLock.id)
        triangle.name = $(this).val()
        $(document).find("#object-list").find(`li[data-id='${clone.mouse.selectedLock.id}']`).html($(this).val())
      }
    });

    $(`.select-point`).on('click', function () {
      if (clone.mouse.mode == 'point') {
        let point = $(this).attr('data-point')
        if (clone.mouse.modePoint && clone.mouse.modePoint == point) {
          clone.mouse.modePoint = null;
          $(`.${point}-class`).removeClass('point-border')
          return;
        }
        $(`.0-class`).removeClass('point-border'); $(`.1-class`).removeClass('point-border'); $(`.2-class`).removeClass('point-border');
        clone.mouse.modePoint = point;
        $(`.${point}-class`).addClass('point-border')
      } else {
        alert('You can use this point selector when you are in "Move Triangle Point" mode.')
      }
    });

    ////////////////////
    // Responsite menu
    // First load object list
    setTimeout(function() {
      $("#object-list").find(".menu-icon").each(function() {
          let id = Number($(this).closest('li').attr('data-id'))
          let thisMeshStructure = clone.findMeshById(clone.map.structure, id)
          if ($(this).hasClass('triangle-down')) {
            thisMeshStructure.status = 0
            $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).hide()
          } else if ($(this).hasClass('triangle-up')) {
            thisMeshStructure.status = 1
            $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).show()
          }
      });
      $("#object-list").show()
    }, 100);

    // PUSH CONTROLL
    if (true) {
      $(document).keydown(e => {
        if (e.ctrlKey) clone.ctrlPressed = true;
        if (e.shiftKey) clone.shiftPressed = true;

        if (e.shiftKey && e.code == 'Digit2') { clone.selectedView = 'XYview-canvas'; clone.fullRefreshCanvasGraphics() }
        if (e.shiftKey && e.code == 'Digit3') { clone.selectedView = 'XZview-canvas'; clone.fullRefreshCanvasGraphics() }
        if (e.shiftKey && e.code == 'Digit4') { clone.selectedView = 'ZYview-canvas'; clone.fullRefreshCanvasGraphics() }
      });

      $(document).keyup(e => {
        if (e.key == "Control") clone.ctrlPressed = false;
        if (e.key == "Shift") clone.shiftPressed = false;
      });

      $(document).click(".tri-list", function(e) {
        // IF PUSH CONTROLL
        if (clone.ctrlPressed == true) {
          clone.ctrlPressed = false
          if (clone.mouse.selectedTri && Object.keys(clone.mouse.selectedTri).length > 0 && clone.mouse.selectedMeshId) {
            if (clone.mouse.selectedTri?.locket) {
              alert(`If a sibling of the triangle is selected, it will not choose another! It have: ${clone.mouse.selectedTri.locket}`)
            } else {

              $(document).find(`li[data-id='${clone.mouse.selectedTri.id}']`).addClass('list-triangle-selected').append('<span class="menu-icon menu-icon-pos-4 clipboard-copy"></span><span class="menu-icon menu-icon-pos-2 clipboard"></span><span class="menu-icon menu-icon-pos-1 delete"></span>')

              let brotherTriId = $(e.target).attr('data-id')
              let parentMeshData = clone.map.data[clone.map.aid].find(mesh => mesh.id == clone.mouse.selectedMeshId)
              let findBrother = parentMeshData.tris.find(list => list.id == brotherTriId && list.id != clone.mouse.selectedTri.id)
  
              if (findBrother) {
                if (!findBrother?.locket) {
                  // save brother locket id-s
                  clone.mouse.selectedTri.locket = findBrother.id
                  findBrother.locket = clone.mouse.selectedTri.id
  
                  clone.mouse.selectedLock = findBrother
  
                  $(document).find(`li[data-id='${clone.mouse.selectedTri.locket}']`).addClass('list-triangle-locket').append('<span class="menu-icon menu-icon-pos-1 delete-locket"></span>')
  
                  clone.refreshLocketDatas(clone.mouse.selectedTri, findBrother)
  
                  $("#selected-tri-container").hide(); $("#selected-mesh-container").hide();
                  $("#selected-locket-container").show()

                  clone.fullRefreshCanvasGraphics()
  
                } else alert(`The selected triangle already has another sibling assigned to it. ${findBrother.locket}`);
              } else alert(`You can only choose a sibling of the triangle!`);
            }
          } else alert('Not selected triangle!');
        }
        clone.triangleContainerShowOptions()
      });
    }

    // DELETE LOCKETS
    $(document).on('click', '.delete-locket', function(e) {
      let triId = $(e.target).closest('li').attr('data-id')
      clone.deleteLocketBrothers(triId)
    });

    // ADD NEW ROOT OBJECT
    $(document).on('click', '#object-add-new', function() {
      let addNewMesh = new Mesh('NEW GROUP', null)
      clone.map.data[clone.map.aid].push(addNewMesh)
      clone.map.structure.push({id: addNewMesh.id, visible: true, status: true, child: []})
      clone.mouse.selectedMeshId = addNewMesh.id
      clone.refreshObjectList()
    });

    // ADD NEW ANIMATION OBJECT
    $(document).on('click', '#animation-add-new', () => {
      let length =  Object.keys(this.map.animations).length + 1
      let name = `New-Animation-${length}`

      let visibleData = this.makeVisibleData()

      console.log(visibleData)
      
      this.map.animations.push([name, [], visibleData])

      this.refreshAnimationsList()
    });

    // ADD NEW ANIMATION FRAME
    $(document).on('click', '#animations-add-frame', () => {
      if (clone.mouse.selectedAnimationIndex != null) {
        const index = clone.mouse.selectedAnimationIndex
        const selectedFrame = $("select[name='animations-select-frame']").val()
        const segment = $("input[name='animations-select-segment']").val()
        if (index != null && selectedFrame != null && segment != null) {          
          this.map.animations[index][1].push([selectedFrame, segment])
          this.refreshAnimationsList()
        }
      } else alert(`Not selected animation object!`)
    });

    // SELECT ANIMATION
    $(document).on('click', '.select-animation', function() {
      if (clone.animationPlayState) clone.animationPlay('stop');

      const index = $(this).attr('data-animation-index')

      if (clone.map.animations[index][2] == null) clone.map.animations[index][2] = clone.makeVisibleData()

      clone.mouse.selectedAnimationIndex = parseInt(index)
      $("#selected-animation-name").val(clone.map.animations[index][0])
      $("#selected-animation-name").prop('disabled', false)

      clone.refreshAnimationsList()

      // TRIGGER VISIBLE
      clone.triggerVisible(index)
    });

    // SELECT FRAME AID
    $(document).on('click', '.frame-row', function() {
      if (clone.animationPlayState) clone.animationPlay('stop');

      clone.map.aid = parseInt($(this).attr('data-aid'))

      $(".frame-row").removeClass('bg-actual-frame')
      $(this).addClass('bg-actual-frame')

      clone.refreshFrameSelect()
    });

    // PLAY ANIMATION
    $(document).on('click', '#animation-play-button', function() {
      const state = clone.animationPlayState ? 'stop' : 'play';
      clone.animationPlay(state)
    });

    // REPEAT-BUTTON
    $(document).on('click', '#animation-repeat-button', function() {
      let state = parseInt($(this).attr('data-value'))
      state = state == 0 ? 1 : 0;
      clone.animationRepeatState = state ? true : false;
      $(this).attr('data-value', state)
      if (clone.animationRepeatState) $(this).html('⟲').attr('title', 'Repeat play animation.'); else $(this).html('1.').attr('title', 'Only once play animation.');
    });

    // OPEN / CLOSE ALL OBJECT LIST
    $(document).on('click', '#object-open-close-all', function() {
      let status = $(this).attr('data-status')
      status = Number(status)

      $("#object-list").removeAttr("style")

      $("#object-list").find(".menu-icon").each(function() {
          let id = Number($(this).closest('li').attr('data-id'))
          if (id) {
            let thisMeshStructure = clone.findMeshById(clone.map.structure, id)
            $(this).removeClass('triangle-up').removeClass('triangle-down')
            if (status) {
              thisMeshStructure.status = 0
              $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).hide(40)
              $(this).addClass('triangle-down')
            } else {
              thisMeshStructure.status = 1
              $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).show(40)
              $(this).addClass('triangle-up')
            }
          }
      });

      $("#object-open-close-all").removeClass("triangle-up triangle-down")
      status == 1 ? $("#object-open-close-all").addClass("triangle-down") : $("#object-open-close-all").addClass("triangle-up")

      status = status == 1 ? 0 : 1;
      $(this).attr('data-status', status)
    });

    // RESIZE OBJECT LIST
    $(document).on('mousedown', "[id$='-list-size-button']", function (e) {
      clone.typeName = $(this).attr('data-type-name')

      clone.isResizing = true;
      clone.startY = e.clientY;
      clone.startHeight = $(`#${clone.typeName}-list`).height();
      e.preventDefault();
    });

    $(document).on('mousemove', function (e) {
      if (clone.isResizing) {
        let diffY = e.clientY - clone.startY
        let newHeight = clone.startHeight + diffY
        
        if (newHeight < 51) newHeight = 50
        if (newHeight > 600) newHeight = 600
        
        $(`#${clone.typeName}-list`).height(newHeight);
      }
    });
    $(document).on('mouseup', function () {
      clone.isResizing = false;
    });

    // ADD NEW LIGHT
    $(document).on('click', '#light-add-new', function() {
      let newLight = new Light('Light-', 0, 0.5, 1, 'point', 'ffddaa', 0.5, 5)
      if (clone.map.lights == null) clone.map.lights = [];
      clone.map.lights.push(newLight)
      setTimeout(() => {
        $(`.light-element[data-light-id='${newLight.id}']`).trigger('click')
      }, 20)
      clone.refreshLightsList()
      clone.fullRefreshCanvasGraphics()
    });

    // SHOW/HIDE ALL LIGHT
    $(document).on('click', '#light-show-hide', function() {      
      clone.options.showAllLights = !clone.options.showAllLights
      clone.refreshLightsShowHideButton()
    });

    // SELECT LIGHT
    $(document).on('click', '.light-element', function() {
      let selectedLightId = parseInt($(this).attr('data-light-id'))

      let selectedLightData = clone.map.lights.find(light => light.id == selectedLightId)
      if (selectedLightId && selectedLightData) {
        clone.mouse.selectedLightId = selectedLightId
        clone.mouse.selectedLightData = selectedLightData
        // reset selected datas
        clone.mouse.selectedMeshId = null
        clone.mouse.selectedTri = {}

        clone.mouse.selectedBeingId = null
        clone.mouse.selectedBeingData = {}
        $('.list-being-selected').removeClass('list-being-selected')
        $('#selected-being-container').hide()

        // modifed selected class
        $('#light-list ul li').each(function () {$(this).removeClass('list-light-selected')});
        $(this).addClass('list-light-selected')

        $("input[name='selected-light-name']").val(selectedLightData.name)
        $("input[name='light-p-X']").val(selectedLightData.p.x); $("input[name='light-p-Y']").val(selectedLightData.p.y); $("input[name='light-p-Z']").val(selectedLightData.p.z);
        $("input[name='light-color']").val(selectedLightData.color); $("input[name='light-intensity']").val(selectedLightData.intensity); $("input[name='light-distance']").val(selectedLightData.distance);
        $("select[name='light-type']").val(selectedLightData.type); $("select[name='light-edit-color']").val(selectedLightData.editcolor); 
        
        $("select[name='light-active']").val(selectedLightData.active ? '1' : '0')

        console.log('selectedLightData.type: ', selectedLightData.type)
        console.log('selectedLightData.active', selectedLightData.active)

        // HEXA COLOR
        let bgColor = clone.isValidHex(selectedLightData.color) ? selectedLightData.color : 'ffffff';
        $("input[name='light-color']").css("background-color", `#${bgColor}`)

        $('#selected-light-container').show()
        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // LIGHT VARIABLES CHANGE
    // INPUT
    $(document).on("input", "input[name='selected-light-name'], input[name='light-p-X'], input[name='light-p-Y'], input[name='light-p-Z'], input[name='light-color'], input[name='light-intensity'], input[name='light-distance']", function() {
      let variableName = $(this).attr('data-name')
      let variableMiddle = $(this).attr('data-middle')
      let type = $(this).attr('type');
      let value = type == 'number' ? parseFloat($(this).val()) : $(this).val();
      variableMiddle ? clone.mouse.selectedLightData[variableMiddle][variableName] = value : clone.mouse.selectedLightData[variableName] = value;

      if (variableName == 'name') $(`.light-element[data-light-id='${clone.mouse.selectedLightData.id}']`).find(".light-name").text(value.toUpperCase());
      if (variableName == 'color') {
        let bgColor = clone.isValidHex(value) ? value : 'ffffff';
        $(this).css("background-color", `#${bgColor}`)
      }
      clone.fullRefreshCanvasGraphics()
    });

    // SELECT
    $(document).on("change", "select[name='light-type'], select[name='light-edit-color'], select[name='light-active']", function() {
      let variableName = $(this).attr('data-name')      
      let value = $(this).val() == 1 ? true : false;

      clone.mouse.selectedLightData[variableName] = value      
    });

    // DELETE LIGHT
    $(document).on('click', '.delete-light', function() {
      let lightId = $(this).attr('data-light-id')
      let result = confirm(`Are you sure you want to delete the light with id ${lightId}?`)
      if (result) {
        let index = clone.map.lights.findIndex(light => light.id == lightId)
        if (index != -1) {
          // console.log(clone.map.lights[index])
          clone.map.lights.splice(index, 1)
          clone.refreshLightsList()
        }
      }
    });

    // SHOW/HIDE EYE LIGHT
    $(document).on('click', '.eye-light', function() {
      let lightId = $(this).attr('data-light-id')
      let light = clone.map.lights.find(light => light.id == lightId)
      if (light) {
        light.visible = !light.visible
        $(this).removeClass('eye-light-up eye-light-down')
        light.visible ? $(this).addClass('eye-light-up') : $(this).addClass('eye-light-down');
        clone.fullRefreshCanvasGraphics()
      }
    });

    // MOVE LIGHTS PREV / NEXT
    $(document).on('click', ".menu-icon.light-up, .menu-icon.light-down", function() {
      let direction = $(this).attr('data-type')
      let lightId = $(this).attr('data-light-id')

      if (clone.map.lights.find(light => light.id == lightId)) {
        let firstIndex = clone.map.lights.findIndex(light => light.id == lightId)
        let secondIndex = firstIndex + parseInt(direction)
        if (clone.map.lights[secondIndex]) {
          [clone.map.lights[firstIndex], clone.map.lights[secondIndex]] = [clone.map.lights[secondIndex], clone.map.lights[firstIndex]]
          clone.mouse.selectedLightId = clone.map.lights[secondIndex].id
          clone.mouse.selectedLightData = clone.map.lights[secondIndex]
          clone.refreshLightsList()
          setTimeout(() => {
            $(`.light-element[data-light-id='${clone.mouse.selectedLightId}']`).trigger('click')
          }, 20)
        }
      }      
    });

    // DUPLICATE LIGHT
    $(document).on('click', ".menu-icon.duplicate-light", function() {
      let lightId = $(this).attr('data-light-id')
      let light = clone.map.lights.find(light => light.id == lightId)
      if (light) {
        let newLight = JSON.parse(JSON.stringify(light)) // deepcopy

        newLight.id = Light.getInstanceCount() + 1
        newLight.name = newLight.name + '-clone'
        Light.setInstanceCount(newLight.id)

        clone.map.lights.push(newLight)

        setTimeout(() => {
          $(`.light-element[data-light-id='${newLight.id}']`).trigger('click')
        }, 20)
        clone.refreshLightsList()
      }
    });

    ///////////
    // BEINGS
    ///////////

    // ADD NEW being
    $(document).on('click', '#being-add-new', function() {
      let name = $("select[name='new-being-selector']").val()

      if (clone.beingsList[name]) {
        let position = new Vec3D(0, 0, 0)        
        let newbeing = new Being(name, clone.beingsList[name].boundingbox, 1, position, 'none', true, '#ffddaa')

        if (typeof clone.map.beings == 'undefined') clone.map.beings = [];
        clone.map.beings.push(newbeing)

        setTimeout(() => {
          $(`.being-element[data-being-id='${newbeing.id}']`).trigger('click')
        }, 10)

        clone.refreshBeingsList()
        clone.fullRefreshCanvasGraphics()
      } else {
        console.log('NINCSEN ILYEN LÉNY A LISTÁBAN!')
      }
    });

    // SHOW/HIDE ALL being
    $(document).on('click', '#being-show-hide', function() {      
      clone.options.showAllbeings = !clone.options.showAllbeings
      clone.refreshBeingsShowHideButton()
    });

    // LET GO being
    $(document).on('click', '#being-let-go', function() {
      clone.mouse.selectedBeingId = null
      clone.mouse.selectedBeingData = null
      clone.refreshBeingListOff()
      clone.refreshBeingsList()
    });

    // SELECT being
    $(document).on('click', '.being-element', function() {
      let selectedbeingId = parseInt($(this).attr('data-being-id'))     

      let selectedBeingData = clone.map.beings.find(being => being.id == selectedbeingId)
      if (selectedbeingId && selectedBeingData) {
        clone.mouse.selectedBeingId = selectedbeingId
        clone.mouse.selectedBeingData = selectedBeingData

        clone.mouse.selectedLightId = null
        clone.mouse.selectedLightData = {}
        $('.list-light-selected').removeClass('list-light-selected')

        // reset selected datas
        clone.mouse.selectedMeshId = null
        clone.mouse.selectedTri = {}
        // modifed selected class
        $('#being-list ul li').each(function () {$(this).removeClass('list-being-selected')});
        $(this).addClass('list-being-selected')

        if (typeof selectedBeingData.angle == 'undefined' || selectedBeingData.angle == 'null' || selectedBeingData.angle == null) selectedBeingData.angle = 0;
        if (typeof selectedBeingData.speed == 'undefined' || selectedBeingData.speed == 'null' || selectedBeingData.speed == null) selectedBeingData.speed = 10;

        clone.refreshBeingDataDOM(clone.mouse.selectedBeingData)

        // SELECTED BEING ANIMATION NAMES LOAD
        if (clone.beingsList[selectedBeingData.filename].animations) {
          let elements = `<option value="none">None</option>`
          for (const [id, data] of Object.entries(clone.beingsList[selectedBeingData.filename].animations)) {
            elements += `<option value="${data[0]}" ${selectedBeingData.type == data[0] ? 'selected' : ''}>${data[0]}</option>`
          }
          $("select[name='being-type']").html(elements)
        }

        // HEXA COLOR
        let bgColor = clone.isValidHex(selectedBeingData.color) ? selectedBeingData.color : 'ffffff';
        $("input[name='being-color']").css("background-color", `#${bgColor}`)

        $('#selected-being-container').show()
        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // being VARIABLES CHANGE
    // INPUT
    $(document).on("input", "input[name='selected-being-name'], input[name='being-ratio'], input[name='being-speed'], input[name='being-energy'], input[name='being-damage'], input[name='being-p-X'], input[name='being-p-Y'], input[name='being-p-Z'], input[name='being-angle'], input[name='being-color'], input[name='being-intensity'], input[name='being-distance']", function() {
      let variableName = $(this).attr('data-name')
      let variableMiddle = $(this).attr('data-middle')
      let type = $(this).attr('type');
      let value = type == 'number' ? parseFloat($(this).val()) : $(this).val();
      variableMiddle ? clone.mouse.selectedBeingData[variableMiddle][variableName] = value : clone.mouse.selectedBeingData[variableName] = value;

      if (variableName == 'name') $(`.being-element[data-being-id='${clone.mouse.selectedBeingData.id}']`).find(".being-name").text(value.toUpperCase());
      if (variableName == 'color') {
        let bgColor = clone.isValidHex(value) ? value : 'ffffff';
        $(this).css("background-color", `#${bgColor}`)
      }

      // ROTATE BEING
      if (variableName == 'angle') {
        clone.mouse.selectedBeingData.boxlines = Being.beingBoxLines(clone.mouse.selectedBeingData.boundingBox, clone.mouse.selectedBeingData[variableName])        
      }
      clone.fullRefreshCanvasGraphics()
    });

    // SELECT
    $(document).on("change", "select[name='being-type'], select[name='being-edit-color'], select[name='being-gravity'], select[name='being-active'], select[name='ap-active'], select[name='ap-name']", function() {
      let variableName = $(this).attr('data-name')
      let value = $(this).val()
      clone.mouse.selectedBeingData[variableName] = value
    });

    // DELETE being
    $(document).on('click', '.delete-being', function() {
      let beingId = $(this).attr('data-being-id')
      let result = confirm(`Are you sure you want to delete the being with id ${beingId}?`)
      if (result) {
        let index = clone.map.beings.findIndex(being => being.id == beingId)
        if (index != -1) {
          // console.log(clone.map.beings[index])
          clone.map.beings.splice(index, 1)
          clone.refreshBeingsList()
        }
      }
    });

    // SHOW/HIDE EYE being
    $(document).on('click', '.eye-being', function() {
      let beingId = $(this).attr('data-being-id')
      let being = clone.map.beings.find(being => being.id == beingId)
      if (being) {
        being.visible = !being.visible
        $(this).removeClass('eye-being-up eye-being-down')
        being.visible ? $(this).addClass('eye-being-up') : $(this).addClass('eye-being-down');
        clone.fullRefreshCanvasGraphics()
      }
    });

    // MOVE beingS PREV / NEXT
    $(document).on('click', ".menu-icon.being-up, .menu-icon.being-down", function() {
      let direction = $(this).attr('data-type')
      let beingId = $(this).attr('data-being-id')

      if (clone.map.beings.find(being => being.id == beingId)) {
        let firstIndex = clone.map.beings.findIndex(being => being.id == beingId)
        let secondIndex = firstIndex + parseInt(direction)
        if (clone.map.beings[secondIndex]) {
          [clone.map.beings[firstIndex], clone.map.beings[secondIndex]] = [clone.map.beings[secondIndex], clone.map.beings[firstIndex]]
          clone.mouse.selectedBeingId = clone.map.beings[secondIndex].id
          clone.mouse.selectedBeingData = clone.map.beings[secondIndex]
          clone.refreshBeingsList()
          setTimeout(() => {
            $(`.being-element[data-being-id='${clone.mouse.selectedbeingId}']`).trigger('click')
          }, 20)
        }
      }      
    });

    // DUPLICATE being
    $(document).on('click', ".menu-icon.duplicate-being", function() {
      let beingId = $(this).attr('data-being-id')
      let being = clone.map.beings.find(being => being.id == beingId)
      if (being) {
        let newbeing = JSON.parse(JSON.stringify(being)) // deepcopy

        newbeing.id = Being.getInstanceCount() + 1
        newbeing.name = newbeing.name + '-clone'
        Being.setInstanceCount(newbeing.id)

        clone.map.beings.push(newbeing)

        setTimeout(() => {
          $(`.being-element[data-light-id='${newbeing.id}']`).trigger('click')
        }, 20)
        clone.refreshBeingsList()
      }
    });


    ////////////////////////
    ////////////////////////
    ////////////////////////

    // OPEN / CLOSE TRIANGLES
    $(document).on('click', ".triangle", function(event) {
      event.stopPropagation()
        let id = Number($(this).closest('li').attr('data-id'))        
        if (id) {
          let thisMeshStructure = clone.findMeshById(clone.map.structure, id)
          if (thisMeshStructure.status) {
            thisMeshStructure.status = 0
            $(this).removeClass('triangle-up').addClass('triangle-down')
            $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).hide(100)
          } else {
            $(this).removeClass('triangle-down').addClass('triangle-up')
            $(this).closest(`ul`).find(`ul[data-parent-id='${id}']`).show(100)
            thisMeshStructure.status = 1
          }
        }
        clone.refreshObjectList()
    });

    // VISIBLE
    $(document).on('click', ".eye", function(event) {
      event.stopPropagation()
        let id = Number($(this).closest('li').attr('data-id'))        
        if (id) {
          let thisMeshElementStructure = clone.findMeshById(clone.map.structure, id)
          if (thisMeshElementStructure) {
            const newVisible = thisMeshElementStructure.visible === 0 ? 1 : 0;
            // [2] Only Objects
            if (clone.map.animations?.[clone.mouse.selectedAnimationIndex]?.[2]) {
              clone.recursiveVisibleChange(thisMeshElementStructure, newVisible)
              // $("#object-list").find(`[data-id='${id}']`).css('border', '1px solid red')            
              // NEW ANIMATED VISIBLE
              clone.map.animations[clone.mouse.selectedAnimationIndex][2][id].visible = newVisible == 1 ? true : false;
              // TRIGGER VISIBLE
              clone.triggerVisible(clone.mouse.selectedAnimationIndex)

              if (clone.map.animations[clone.mouse.selectedAnimationIndex][2] == null) clone.map.animations[clone.mouse.selectedAnimationIndex][2] = clone.makeVisibleData()
            } else {
              // SIMPLE
              clone.recursiveVisibleChange(thisMeshElementStructure, newVisible)
            }
          }
          clone.fullRefreshCanvasGraphics()
        }
    });

    // MESH SELECTING
    $(document).on('click', ".mesh-name", function(event) {
        event.stopPropagation()

        // Töröld a korábban kijelölt háromszöghöz tartozó ikonokat és class-okat
        $('#object-list').find('.list-triangle-selected').removeClass('list-triangle-selected').find('.menu-icon').remove()
        $('#object-list').find('.list-triangle-locket').removeClass('list-triangle-locket').find('.menu-icon').remove()

        clone.mouse.selectedTri = null
        clone.mouse.selectedLock = null
        let id = $(this).attr('data-id')
        clone.selectedMeshClassChange(id)
    });

    // TRIANGLE SELECTING
    $(document).on('click', ".tri-list", function() {
      // NOT PUSH CONTROLL
      clone.refreshObjectList()
      if (!clone.ctrlPressed) {   // not use controll
        // all locket class remove
        $("#object-list").find('*').removeClass('list-triangle-locket')
        $("#object-list").find('span.delete-locket').remove()
  
        let triId = $(this).attr('data-id')
  
        let findedTri = null
        // SEARCH TRI
        findedTri = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == triId)
  
        if (findedTri) {
          clone.mouse.selectedLightId = null
          clone.mouse.selectedLightData = {}
          clone.refreshLightListOff()

          clone.mouse.selectedTri = findedTri
          // remove selected class graph
          if (clone.mouse.selectedTri && clone.mouse.selectedTri.id) {
            $(document).find(`li[data-id='${clone.mouse.selectedTri.id}']`).removeClass('list-triangle-selected').find('.delete').remove();
            $(document).find(`li[data-id='${clone.mouse.selectedTri.id}']`).removeClass('list-triangle-locket').find('.delete').remove();
            $(document).find(`li[data-id='${clone.mouse.selectedTri.id}']`).find('.clipboard').remove();
            $(document).find(`li[data-id='${clone.mouse.selectedTri.id}']`).find('.clipboard-copy').remove();
          }
          // modify selected parent Mash graph
          $(document).find(`li[data-id='${clone.mouse.selectedMeshId}'].mesh-name`).removeClass('list-mesh-selected')
          clone.mouse.selectedMeshId = $(this).closest('ul').attr('data-parent-id')
          $(document).find(`li[data-id='${clone.mouse.selectedMeshId}'].mesh-name`).addClass('list-mesh-selected')
  
          // add new selectedTri
          clone.mouse.selectedTri = findedTri
          $("#selected-tri-name").val(clone.mouse.selectedTri.name)
          $("#selected-tri-name").attr('data-id', clone.mouse.selectedTri.id)
          $("#selected-mesh-container").hide()

          // if isset Locket Brother
          if (clone.mouse.selectedTri?.locket) {
            clone.mouse.selectedLock = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == clone.mouse.selectedTri.locket)

            $(document).find(`li[data-id='${clone.mouse.selectedTri.locket}']`).addClass('list-triangle-locket').append('<span class="menu-icon menu-icon-pos-1 delete-locket"></span>')

            clone.refreshLocketDatas(clone.mouse.selectedTri, clone.mouse.selectedLock)

            const value = clone.mouse.selectedTri.normal === true || clone.mouse.selectedTri.normal === 'true' ? 'true' : 'false';
            $(`select[name='lock-normal']`).val(value);

            $("#selected-tri-container").hide(); $("#selected-locket-container").show();
          } else {
            const value = clone.mouse.selectedTri.normal === true || clone.mouse.selectedTri.normal === 'true' ? 'true' : 'false';
            $(`select[name='tri-normal']`).val(value);            

            $("#selected-locket-container").hide(); $("#selected-tri-container").show();
          }

          // add selected triangle graph
          $(document).find(`li[data-id='${triId}']`).addClass('list-triangle-selected')

          if(clone.map.aid == 0) {
            $(document).find(`li[data-id='${triId}']`).append('<span class="menu-icon menu-icon-pos-4 clipboard-copy-tri"></span><span class="menu-icon menu-icon-pos-2 clipboard"></span><span class="menu-icon menu-icon-pos-1 delete"></span>');
          }

          clone.refreshTriangleDatas()
          clone.fullRefreshCanvasGraphics()
          clone.triangleContainerShowOptions()
        }
      }
    });

    // TRIANGLE DELETE
    $(document).on('click', ".delete", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let triId = $(this).closest('.list-triangle-selected').attr('data-id')

      let result = confirm(`Are you sure you want to delete the triangle with id ${triId}?`)
      if (result) {
        // FIND TRI MESH
        let selectedObject = clone.map.data[clone.map.aid].find(obj => obj.tris.some(triangle => triangle.id == triId));
        if (selectedObject) {
          // FIND TRI
          let selectedTri = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == triId)
          // CHECK LOCKET BROTHER
          if (selectedTri?.locket) {
            let selectedTriLocket = clone.map.data[clone.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == selectedTri.locket)
            if (selectedTriLocket) delete selectedTriLocket.locket
          }
          // felülírjuk hogy ne legyen benne a megtalált háromszög
          selectedObject.tris = selectedObject.tris.filter(triangle => triangle.id != triId);
        }
        clone.mouse.selectedTri = null
  
        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // CLIPBOARD 
    $(document).on('click', ".clipboard", function(event) {      /// 4921
      event.stopPropagation()
      clone.saveMapMemory('save')

      let triId = $(this).closest('.list-triangle-selected').attr('data-id')

      let selectedObject = clone.map.data[clone.map.aid].find(obj => obj.tris.some(triangle => triangle.id == triId));
      if (selectedObject) {
        clone.deleteLocketBrothers(triId) // delete locket brother
        clone.clipboardMemory.tris.push(selectedObject.tris.filter(triangle => triangle.id == triId)[0]) // copy clipboard
        localStorage.setItem('clipboardMemory', JSON.stringify(clone.clipboardMemory))

        selectedObject.tris = selectedObject.tris.filter(triangle => triangle.id != triId) // delete triangle
      }
      clone.mouse.selectedTri = null

      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // CLIPBOARD-COPY TRI IN CLIPBOARD
    $(document).on('click', ".clipboard-copy-tri", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let triId = $(this).closest('.list-triangle-selected').attr('data-id')

      let selectedObject = clone.map.data[clone.map.aid].find(obj => obj.tris.some(triangle => triangle.id == triId));
      if (selectedObject) {
        let selectedTri = selectedObject.tris.filter(triangle => triangle.id == triId)[0]
        let cloneTri = clone.deepCopy(selectedTri)
        cloneTri.id = this.id = Date.now().toString().slice(-5) + '-' + Math.floor(Math.random() * 99999)
        cloneTri.name = cloneTri.id + '-clone'
        delete cloneTri.locket

        clone.clipboardMemory.tris.push(cloneTri) // copy clipboard
        localStorage.setItem('clipboardMemory', JSON.stringify(clone.clipboardMemory))
      }
      clone.mouse.selectedTri = null

      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // DUPLICATE
    $(document).on('click', ".duplicate", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('.mesh-name').attr('data-id')

      let selectedMeshStructure = clone.findMeshById(clone.map.structure, meshId)
      let selectedMeshData = clone.map.data[clone.map.aid].find(mesh => mesh.id == meshId)

      if (selectedMeshStructure && selectedMeshData) {
        // function
        let duplicatedFunction = function(dupicatedStructure, parent_id, mapData) {
          let newMesh = new Mesh('', parent_id);
          newMesh.name = 'duplicated-' + newMesh.id;
          newMesh.lineColor = 'orange';
          newMesh.tris = [];

          let getDatas = mapData.find(mesh => mesh.id == dupicatedStructure.id);
      
          getDatas.tris.forEach(tri => {
            let cloneTri = clone.deepCopy(tri);
            newMesh.tris.push(new Triangle(
              new Vec3D(cloneTri.p[0].x, cloneTri.p[0].y, cloneTri.p[0].z),
              new Vec3D(cloneTri.p[1].x, cloneTri.p[1].y, cloneTri.p[1].z),
              new Vec3D(cloneTri.p[2].x, cloneTri.p[2].y, cloneTri.p[2].z),
              cloneTri.t[0], cloneTri.t[1], cloneTri.t[2],
              cloneTri.texture, cloneTri.rgba, cloneTri.normal, null
            ));
          });

          // ADD NEW ID-S
          let lastIdNumber = Mesh.getInstanceCount();
          let idMapping = {};
          idMapping[dupicatedStructure.id] = newMesh.id;
      
          dupicatedStructure = {
            ...dupicatedStructure,
            id: newMesh.id,
            parent_id: parent_id,
            child: dupicatedStructure.child.map(childId => childId)
          };
      
          Mesh.setInstanceCount(lastIdNumber + 1);
      
          // ADD DUPLICATED IN DATA
          mapData.push(newMesh);
      
          // RECURSION FOR CHILDREN
          if (Array.isArray(dupicatedStructure.child)) {
            dupicatedStructure.child = dupicatedStructure.child.map(child => {
              return duplicatedFunction(child, newMesh.id, mapData);
            });
          }
      
          return dupicatedStructure;
        }

        // start
        let dupicatedStructure = clone.deepCopy(selectedMeshStructure)
        dupicatedStructure = duplicatedFunction(dupicatedStructure, selectedMeshData.parent_id, clone.map.data[clone.map.aid])

        let parent = clone.findMeshParent(clone.map.structure, meshId)
        // push use have children or not have
        parent ? parent.child.push(dupicatedStructure) : clone.map.structure.push(dupicatedStructure);
      }

      clone.mouse.selectedTri = null

      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // ADD MESH CHILD
    $(document).on('click', ".menu-icon.plus", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')
      clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = meshId;

      let parentMeshData = clone.map.data[clone.map.aid].find(element => element.id == meshId)
      if (parentMeshData) {
        let addNewMesh = new Mesh('new', parentMeshData.id)
        addNewMesh.name = `${parentMeshData.name}-${addNewMesh.id}`
        clone.map.data[clone.map.aid].push(addNewMesh)

        let parentMeshStructure = clone.findMeshById(clone.map.structure, meshId)
        if (parentMeshStructure) {
          // DEFINITELY OPEN PARENT
          parentMeshStructure.status = 1          
          parentMeshStructure.child.push({id: addNewMesh.id, status: 1, visible: 1, child: []})
        }
        clone.mouse.selectedMeshId = addNewMesh.id

        clone.objectNameAndTextInfo()
      }
      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // MOVE DATA BROTHER PREV / NEXT
    $(document).on('click', ".menu-icon.up, .menu-icon.down", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let type = $(this).attr('data-type')
      let meshId = $(this).closest('li').attr('data-id')

      clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = meshId;

      let structureAllBrothersIds = clone.findMeshBrothers(clone.map.structure, meshId)

      let firstId = meshId
      let secondId = clone.getMapNextOrPrevId(firstId, structureAllBrothersIds, type)

      if (meshId && firstId && secondId) {  
        // MAP.DATA CHANGE
        let mapDataFirst = clone.map.data[clone.map.aid].find(element => element.id == firstId); let mapDataFirstCopy = { ...mapDataFirst };
        let mapDataSecond = clone.map.data[clone.map.aid].find(element => element.id == secondId); let mapDataSecondCopy = { ...mapDataSecond };
        [mapDataFirst, mapDataSecond] = [mapDataSecondCopy, mapDataFirstCopy]

        // MAP.STRUCTURE CHANGE
        let parent = clone.findMeshParent(clone.map.structure, firstId); 
        if (!parent) parent = { child: clone.map.structure }; // Ha a szülő maga a root structure

        let indexFirst = parent.child.findIndex(el => el.id == firstId);
        let indexSecond = parent.child.findIndex(el => el.id == secondId);

        if (indexFirst !== -1 && indexSecond !== -1)
          [parent.child[indexFirst], parent.child[indexSecond]] = [parent.child[indexSecond], parent.child[indexFirst]]
        
        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // MOVE DATA BACK PARENT
    $(document).on('click', ".menu-icon.back", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')

      clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = meshId;

      // MOVED DATA
      let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == meshId)
      let mapStructureSelected = clone.findMeshById(clone.map.structure, meshId)

      if (mapDataSelected.parent_id != null) {
        let mapStructureParent = clone.findMeshById(clone.map.structure, mapDataSelected.parent_id)
        let mapDataParent = clone.map.data[clone.map.aid].find(element => element.id == mapStructureParent.id)
        if (mapDataParent.parent_id != null) {
          // PARENT + PARENT
          let mapStructureParentParent = clone.findMeshById(clone.map.structure, mapDataParent.parent_id)

          let mapStructureSelectedCopy = {...mapStructureSelected}
          mapDataSelected.parent_id = mapStructureParentParent.id
          mapStructureParentParent.child.push(mapStructureSelectedCopy)

          const index = mapStructureParent.child.findIndex(element => element.id == meshId)
          if (index !== -1) mapStructureParent.child.splice(index, 1);

          clone.refreshObjectList()
          clone.fullRefreshCanvasGraphics()
        } else {
          // PARENT + NULL
          let mapStructureParentNull = clone.findMeshById(clone.map.structure, mapDataParent.id)

          let mapStructureSelectedCopy = {...mapStructureSelected}
          mapDataSelected.parent_id = null
          clone.map.structure.push(mapStructureSelectedCopy)

          const index = mapStructureParentNull.child.findIndex(element => element.id == meshId)
          if (index !== -1) mapStructureParentNull.child.splice(index, 1);

          clone.refreshObjectList()
          clone.fullRefreshCanvasGraphics()
        }
      }
    });

    $(document).on('click', ".menu-icon.back-blend-in", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')

      clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = meshId;

      // MOVED MESH DATA
      let mapDataSelected = clone.map.data[clone.map.aid].find(element => element.id == meshId)
      let mapStructureSelected = clone.findMeshById(clone.map.structure, meshId)

      if (mapStructureSelected.child.length == 0) {
        if (mapDataSelected.parent_id != null) {
          let mapStructureParent = clone.findMeshById(clone.map.structure, mapDataSelected.parent_id)
          
          let mapDataParent = clone.map.data[clone.map.aid].find(element => element.id == mapStructureParent.id)
          // copy triangles
          for (const [key, value] of Object.entries(mapDataSelected.tris)) mapDataParent.tris.push(value);
          // delete structure
          const indexS = mapStructureParent.child.findIndex(element => element.id == meshId)
          if (indexS !== -1) mapStructureParent.child.splice(indexS, 1);
          // delete data
          let index = clone.map.data[clone.map.aid].findIndex(element => element.id == meshId)
          if (index !== -1) clone.map.data[clone.map.aid].splice(index, 1);
          // change selected mesh
          clone.mouse.selectedMeshId = mapDataSelected.parent_id;       
  
          clone.refreshObjectList()
          clone.fullRefreshCanvasGraphics()
        }
      } else {
        alert('As long as the group has children, it cannot be merged with the parent element!')
      }
    });

    // DELETE MESH
    $(document).on('click', ".menu-icon.delete-group", function(event) {
      let result = confirm(`Are you sure you want to delete Group?`)
      if (result) {
        event.stopPropagation()
        clone.saveMapMemory('save')

        let meshId = $(this).closest('li').attr('data-id')  
        clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = null;
        let getMeshStructure = clone.findMeshById(clone.map.structure, meshId)

        // FIND MESH ALL MESH IDS
        let deletedIds = clone.getAllMeshTreeIds(getMeshStructure)
        if (deletedIds) {
          deletedIds.forEach(meshId => {
            // delete structure
            clone.deleteMeshParent(clone.map.structure, meshId)
            // delete data
            let index = clone.map.data[clone.map.aid].findIndex(element => element.id == meshId)
            if (index != -1) clone.map.data[clone.map.aid].splice(index, 1);
          });
        }
        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // DELETE ANIMATION
    $(document).on('click', ".menu-icon.delete-animation", function(event) {
      const index = $(this).attr('data-animation-index') // console.log(index)
      
      if (index !== null && index !== undefined && !isNaN(Number(index))) {
        let result = confirm(`Are you sure you want to delete animation witch the index is ${index}?`)
        if (result) {
          event.stopPropagation()
          clone.saveMapMemory('save')

          clone.map.animations.splice(index, 1)

          clone.refreshAnimationsList()
        }
      }
    });

    // DELETE ANIMATION FRAME
    $(document).on('click', ".menu-icon.delete-animation-frame", function(event) {
      const animationIndex = clone.mouse.selectedAnimationIndex
      const frameIndex = $(this).attr('data-animation-frame-index')

      if (animationIndex != null && frameIndex != null && !isNaN(Number(frameIndex))) {
        const animationName = clone.map.animations[animationIndex][0]
        let result = confirm(`Are you sure you want to delete element ${frameIndex} from the '${animationName}' animation array?`)
        if (result) {
          event.stopPropagation()
          clone.saveMapMemory('save')

          clone.map.animations[animationIndex][1].splice(frameIndex, 1)
          clone.refreshAnimationsList()
        }
      }
    });

    // CHANGE ANIMATION FRAME
    $(document).on('click', ".menu-icon.up-animation-frame, .menu-icon.down-animation-frame", function(event) {
      const way = parseInt($(this).attr('data-way'))
      const animationIndex = parseInt(clone.mouse.selectedAnimationIndex)
      const frameIndex = parseInt($(this).attr('data-animation-frame-index'))

      if (way != null && !isNaN(way) && animationIndex != null && frameIndex != null && !isNaN(Number(frameIndex))) {
        event.stopPropagation()
        clone.saveMapMemory('save')

        if (clone.map.animations[animationIndex][1][frameIndex] && clone.map.animations[animationIndex][1][frameIndex + way]) {
          [clone.map.animations[animationIndex][1][frameIndex], clone.map.animations[animationIndex][1][frameIndex + way]] = [clone.map.animations[animationIndex][1][frameIndex + way], clone.map.animations[animationIndex][1][frameIndex]]
          clone.refreshAnimationsList()
        }
      }
    });

    // CLICK TEXTURE
    $(document).on('click', ".texture-minipic", function(event) {
      let textureName = $(this).attr('data-texture-name')

      if (clone.mouse.selectedTri && !(Object.keys(clone.mouse.selectedTri).length == 0)) {
        if (clone.mouse.selectedTri.texture?.name) clone.mouse.selectedTri.texture.name = textureName;
        if (clone.mouse.selectedLock?.texture?.name) clone.mouse.selectedLock.texture.name = textureName;
        $('#menu-right').animate({
          scrollTop: $('#object-list-head').offset().top - $('#menu-right').offset().top + $('#menu-right').scrollTop()
        }, 300, 'swing');
        clone.refreshTriangleDatas()
        clone.fullRefreshCanvasGraphics()
      }
    });

    // CLIPBOARD MESH
    $(document).on('click', ".menu-icon.clipboard", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')
      clone.mouse.selectedTri = null; clone.mouse.selectedMeshId = null;
      let getMeshStructure = clone.findMeshById(clone.map.structure, meshId)
      // find mesh all tree ids
      let clipIds = clone.getAllMeshTreeIds(getMeshStructure)
      if (clipIds) {
        clipIds.forEach(meshId => {          
          let mapdataRow = clone.map.data[clone.map.aid].find(mesh => mesh.id == meshId)
          clone.clipboardMemory.meshs.push(mapdataRow)
          localStorage.setItem('clipboardMemory', JSON.stringify(clone.clipboardMemory))
          // delete structure
          clone.deleteMeshParent(clone.map.structure, meshId)
          // delete data
          let index = clone.map.data[clone.map.aid].findIndex(element => element.id == meshId)
          if (index != -1) clone.map.data[clone.map.aid].splice(index, 1);
        });
      }

      clone.refreshObjectList()
      clone.fullRefreshCanvasGraphics()
    });

    // CLIPBOARD COPY MESH
    $(document).on('click', ".menu-icon.clipboard-copy", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')
      clone.mouse.selectedTri = null
      clone.mouse.selectedMeshId = null
      let getMeshStructure = clone.findMeshById(clone.map.structure, meshId)

      if (getMeshStructure) {
        let originalToNewIdMap = {}

        const newId = Mesh.getInstanceCount() + 1
        Mesh.setInstanceCount(newId)
        originalToNewIdMap[getMeshStructure.id] = newId

        // DATA
        let meshData = clone.map.data[clone.map.aid].find(m => m.id == getMeshStructure.id)
        let meshCopy = clone.deepCopy(meshData)

        meshCopy.name += `-${newId}`

        let newTris = []
        meshCopy.tris.forEach(tri => {
          const t = clone.deepCopy(tri)
          newTris.push(new Triangle(
            new Vec3D(t.p[0].x, t.p[0].y, t.p[0].z),
            new Vec3D(t.p[1].x, t.p[1].y, t.p[1].z),
            new Vec3D(t.p[2].x, t.p[2].y, t.p[2].z),
            t.t[0], t.t[1], t.t[2],
            t.texture,
            t.rgba,
            t.normal,
            null
          ))
        })
        meshCopy.tris = newTris

        meshCopy.id = newId
        meshCopy.parent_id = null

        clone.clipboardMemory.meshs.push(meshCopy)
        localStorage.setItem('clipboardMemory', JSON.stringify(clone.clipboardMemory))

        // STRUCTURE
        let newStructureNode = {
          ...clone.deepCopy(getMeshStructure),
          id: newId,
          child: []
        }

        if (Array.isArray(getMeshStructure.child)) {
          for (let child of getMeshStructure.child) {
            let newChild = clone.cloneStructure(child, newId)
            newStructureNode.child.push(newChild)
          }
        }

        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    })

    // CLIPBOARD COPY TRIANGLE
    $(document).on('click', ".menu-icon.clipboard-triangle-copy", function(event) {
      event.stopPropagation()
      clone.saveMapMemory('save')

      let meshId = $(this).closest('li').attr('data-id')
      clone.mouse.selectedTri = null
      clone.mouse.selectedMeshId = null
      let getMeshStructure = clone.findMeshById(clone.map.structure, meshId)

      if (getMeshStructure) {
        let originalToNewIdMap = {}

        const newId = Mesh.getInstanceCount() + 1
        Mesh.setInstanceCount(newId)
        originalToNewIdMap[getMeshStructure.id] = newId

        // DATA
        let meshData = clone.map.data[clone.map.aid].find(m => m.id == getMeshStructure.id)
        let meshCopy = clone.deepCopy(meshData)
        // new mesh id
        meshCopy.id = newId
        meshCopy.parent_id = null
        //new tri id
        meshCopy.tris.forEach(tri => {
          tri.id = Date.now().toString().slice(-5) + '-' + Math.floor(Math.random() * 99999)
          tri.locket = null
        })
        // add clipboard
        clone.clipboardMemory.meshs.push(meshCopy)
        localStorage.setItem('clipboardMemory', JSON.stringify(clone.clipboardMemory))

        // STRUCTURE
        let newStructureNode = {
          ...clone.deepCopy(getMeshStructure),
          id: newId,
          child: []
        }

        if (Array.isArray(getMeshStructure.child)) {
          for (let child of getMeshStructure.child) {
            let newChild = clone.cloneStructure(child, newId)
            newStructureNode.child.push(newChild)
          }
        }

        clone.refreshObjectList()
        clone.fullRefreshCanvasGraphics()
      }
    })

    $(document).on('click', '.tree .toggle', function() {      
      $(this).parent().toggleClass('open');
    });

    //////////////////
    // KEYS | Add keys
    //////////////////
    document.addEventListener('keydown', (event) => {
      // console.log(this.keys)
      const active = document.activeElement

      const isFormField = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)
      if (isFormField) return;

      this.keys[event.code] = true
      this.checkKeyboardInputs(event)

      // IF MOUSE USE
      if (document.pointerLockElement == document.body) {
        // screen-canvas refresh
        this.moveViewInputs(event)
        if (document.waitTime) return;
        document.waitTime = setTimeout(() => { document.waitTime = null }, 5)        
        this.refreshScreen();
      }
      // ALLOWED BUTTONS
      if (event.code == 'Enter') {
        const activeElement = document.activeElement
        if (activeElement.tagName == 'INPUT' || activeElement.tagName == 'TEXTAREA') {
          activeElement.blur(); event.preventDefault();
        }
        return;
      }

      if (event.key == '_') return;
      if (event.code == 'F12') return;
      if (event.code == 'Space') return;
      if (event.ctrlKey && event.shiftKey && event.code == 'KeyC') return;
      if (event.shiftKey && event.code == 'F5') return;
      if (event.code.startsWith('Digit') || event.code.startsWith('Key') || event.code.startsWith('Arrow')) return;
      if (event.code == 'Backspace' || event.code == 'Period' || event.code == 'Minus' || event.code == 'NumpadSubtract' || event.code == 'Digit0' || event.code == 'Backquote' || event.code == 'Numpad0' || event.code == 'Delete' || event.code == 'Home' || event.code == 'End' || event.code == 'Tab') return;

      if (['F1', 'F2', 'F3', 'F4'].includes(event.code)) {
        switch (event.code) {
          case 'F1': $("button[name='screen-canvas']").trigger('click'); break;
          case 'F2': $("button[name='XYview-canvas']").trigger('click'); break;
          case 'F3': $("button[name='XZview-canvas']").trigger('click'); break;
          case 'F4': $("button[name='ZYview-canvas']").trigger('click'); break;
        }
        event.preventDefault(); // DISABLED
        return;
      }
     
      event.preventDefault()  // DISABLED
    });
    document.addEventListener('keyup', (event) => {
      this.keys[event.code] = false
    })

    // MOUSE INIT
    this.lookMouseApi()
  }

  maxDecimals(p) {
    p.x = this.maxDecimalOptions(p.x); p.y = this.maxDecimalOptions(p.y); p.z = this.maxDecimalOptions(p.z);
    return p;
  }

  maxDecimalOptions(num) {
    return parseFloat(num.toFixed(3));
  }

  // TRANSFORM MESH
  recursiveTransform(mode, mesh, transformData) {
    let modifyData = { x: 0, y: 0, z: 0 }
    let transform = false

    // MOVE
    if (transformData.type == 'move') {
      modifyData[transformData.axisx] = transformData.directionx * transformData.movesize
      modifyData[transformData.axisy] = transformData.directiony * transformData.movesize

      transform = this.graph.matrix_MakeTranslation(modifyData.x, modifyData.y, modifyData.z)
    }

    // TÜKRÖZÉS
    if (transformData.type == 'mirror') {
      // console.log(transformData); console.log(transformData.axis);
      transform = this.graph.matrix_MakeMirror(transformData.axis)
    }

    // ROTATE
    if (transformData.type == 'rotate') {
      if (mode == 'mesh') {
        let angleValue = transformData.directionsign * this.graph.angleToRandian(transformData.anglesize)

        // FIND ALL MESH GROUP
        let meshStructureNode = this.findMeshById(this.map.structure, mesh.id)
        let groupIds = this.getAllMeshTreeIds(meshStructureNode)
        let groupMeshList = this.map.data[this.map.aid].filter(item => groupIds.includes(item.id))

        // CENTER POINT
        let mPos = this.graph.calculateGroupAveragePosition(groupMeshList)

        let matTranslateToOrigin = this.graph.matrix_MakeTranslation(-mPos.x + this.options.origo.x, -mPos.y + this.options.origo.y, -mPos.z + this.options.origo.z)

        let matRotate = null;
        if (this.selectedView == 'XYview-canvas') matRotate = this.graph.matrix_MakeRotationX(angleValue)
        if (this.selectedView == 'XZview-canvas') matRotate = this.graph.matrix_MakeRotationY(angleValue)
        if (this.selectedView == 'ZYview-canvas') matRotate = this.graph.matrix_MakeRotationZ(angleValue)

        let transform = this.graph.matrix_MultiplyMatrix(matTranslateToOrigin, matRotate)

        // ROTATE ALL MESH
        for (let meshItem of groupMeshList) {
          for (let tri of meshItem.tris) {
            for (let i = 0; i < 3; i++) {
              tri.p[i] = this.graph.matrix_MultiplyVector(transform, tri.p[i]);
            }
          }
        }

      } else {
        alert('No Mesh selected!');
      }
    }

    // SIZE
    if (transformData.type == 'size') {
      transform = this.graph.matrix_MakeScale(transformData.movesize)
    }

    // TRANSFORM
    if (transform) {
      // console.log(transform)

      // MESH
      if (mode == 'mesh') {
        let meshData = this.map.data[this.map.aid].find(mapMesh => mapMesh.id == mesh.id)
        if (Array.isArray(meshData.tris) && meshData.tris.length > 0) {
          meshData.tris.forEach(tri => {
            tri.p[0] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, tri.p[0]))
            tri.p[1] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, tri.p[1]))
            tri.p[2] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, tri.p[2]))
          });
        }

        if (Array.isArray(mesh.child) && mesh.child.length > 0) {
          mesh.child.forEach(child => {
            this.recursiveTransform(mode, child, transformData)
          });
        }
      }

      // RECTANGLE
      if (mode == 'rectangle') {
        this.mouse.selectedTri.p[0] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedTri.p[0]))
        this.mouse.selectedTri.p[1] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedTri.p[1]))
        this.mouse.selectedTri.p[2] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedTri.p[2]))

        this.mouse.selectedLock.p[0] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedLock.p[0]))
        this.mouse.selectedLock.p[1] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedLock.p[1]))
        this.mouse.selectedLock.p[2] = this.maxDecimals(this.graph.matrix_MultiplyVector(transform, this.mouse.selectedLock.p[2]))
      }
    }
  }

  // TRIANGLE INPUTS
  refreshTriangleDatas() {
    $("input[name='tri-p1-X']").val(this.mouse.selectedTri.p[0].x); $("input[name='tri-p1-Y']").val(this.mouse.selectedTri.p[0].y)
    $("input[name='tri-p1-Z']").val(this.mouse.selectedTri.p[0].z); $("input[name='tri-t1-U']").val(this.mouse.selectedTri.t[0].u)
    $("input[name='tri-t1-V']").val(this.mouse.selectedTri.t[0].v)

    $("input[name='tri-p2-X']").val(this.mouse.selectedTri.p[1].x); $("input[name='tri-p2-Y']").val(this.mouse.selectedTri.p[1].y)
    $("input[name='tri-p2-Z']").val(this.mouse.selectedTri.p[1].z); $("input[name='tri-t2-U']").val(this.mouse.selectedTri.t[1].u)
    $("input[name='tri-t2-V']").val(this.mouse.selectedTri.t[1].v);

    $("input[name='tri-p3-X']").val(this.mouse.selectedTri.p[2].x); $("input[name='tri-p3-Y']").val(this.mouse.selectedTri.p[2].y)
    $("input[name='tri-p3-Z']").val(this.mouse.selectedTri.p[2].z); $("input[name='tri-t3-U']").val(this.mouse.selectedTri.t[2].u)
    $("input[name='tri-t3-V']").val(this.mouse.selectedTri.t[2].v);

    if (typeof this.mouse.selectedTri.normal === 'undefined') this.mouse.selectedTri.normal = false;
    if (this.mouse.selectedTri.normal === 'false') this.mouse.selectedTri.normal = false;
    if (this.mouse.selectedTri.normal === 'true') this.mouse.selectedTri.normal = true;
    if (typeof this.mouse.selectedTri.transparent === 'undefined') this.mouse.selectedTri.transparent = false;
    if (this.mouse.selectedTri.transparent === 'false') this.mouse.selectedTri.transparent = false;
    if (this.mouse.selectedTri.transparent === 'true') this.mouse.selectedTri.transparent = true;

    $("select[name='tri-normal']").val(this.mouse.selectedTri.normal ? 'true' : 'false') 
    $("select[name='tri-transparent']").val(this.mouse.selectedTri.transparent ? 'true' : 'false')

    let textInfo = this.mouse.selectedTri.texture || null;
    let textData = this.graph?.text?.pic?.[this.mouse?.selectedTri?.texture?.name]?.[0] ?? null;
    textInfo.animframe = this.graph.text?.[this.mouse.selectedTri?.texture?.name]?.length || 1;

    // console.log(textInfo); console.log(textData);

    if (textData && textInfo) {
      $("#selected-texture-container .texture-minipic-selected").attr('src', textData.link).attr('alt', textData.name).attr('data-texture-name', textData.name)
      $("#selected-texture-container .texture-minipic-name").html(textData.name)
      
      $("select[name='tri-animate']").val(textInfo.animate ? "true" : "false");
      textInfo.animframe > 1 
      ? $("select[name='tri-animate']").prop('disabled', false)
      : $("select[name='tri-animate']").prop('disabled', true)
      
      $("input[name='tri-animframe']").val(textInfo.animframe)
      $("input[name='tri-animspeed']").val(textInfo.animspeed)
    }
  }

  // RECTANGLE INPUTS
  refreshRectangleDatas() {
    $("input[name='rec-t1-U']").val(this.mouse.selectedTri.t[0].u)
    $("input[name='rec-t1-V']").val(this.mouse.selectedTri.t[0].v)
    $("input[name='rec-t2-U']").val(this.mouse.selectedTri.t[1].u)
    $("input[name='rec-t2-V']").val(this.mouse.selectedTri.t[1].v)
    $("input[name='rec-t3-U']").val(this.mouse.selectedTri.t[2].u)
    $("input[name='rec-t3-V']").val(this.mouse.selectedTri.t[2].v)
  }

  // REFRESH LOCKET TRIANGLES
  refreshLocketDatas(tri1, tri2) {
    if (tri1 && tri2) {
      let tri1Data = this.map.data[this.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == tri1.id)
      let tri2Data = this.map.data[this.map.aid].flatMap(obj => obj.tris).find(triangle => triangle.id == tri2.id)
  
      $(`input[id='selected-tri-name-1']`).val(tri1Data.name)
      $(`input[id='selected-tri-name-2']`).val(tri2Data.name)
  
      $("input[name='lock-t1-U']").val(tri1.t[0].u); $("input[name='lock-t1-V']").val(tri1.t[0].v);
      $("input[name='lock-t2-U']").val(tri1.t[1].u); $("input[name='lock-t2-V']").val(tri1.t[1].v);
      $("input[name='lock-t3-U']").val(tri1.t[2].u); $("input[name='lock-t3-V']").val(tri1.t[2].v);
    }
  }

  // JQUERY MASH 
  selectedMeshClassChange(mashId) {
    let selectedMesh = this.map.data[this.map.aid].find(mesh => mesh.id == mashId)
    if (selectedMesh) {
      this.mouse.selectedLightId = null
      this.mouse.selectedLightData = {}
      this.refreshLightListOff()

      this.mouse.selectedMeshId = selectedMesh.id

      // line color setting
      $(`select[name='line-color'] option[value='${selectedMesh.lineColor}']`).prop('selected', true)

      // pervious setting
      $(`select[name='mesh-pervious'] option[value='${selectedMesh.pervious ? 'true' : 'false'}']`).prop('selected', true)
      
      // active setting
      $(`select[name='mesh-active'] option[value='${selectedMesh.active ? 'true' : 'false'}']`).prop('selected', true)

      // discard selected triange
      $('#object-list').find('.delete').remove()
      $('#object-list').find('.mesh-name').removeClass('child-style') // mesh child seledted class remove
      $("#object-list").find('.list-triangle-selected').removeClass('list-triangle-selected')
      $("#object-list").find('.list-triangle-locket').removeClass('list-triangle-locket')
      $("#object-list").find('.list-mesh-selected').removeClass('list-mesh-selected')
      $("#selected-tri-container").hide()

      // new Mesh selecting
      $(document).find(`li[data-id='${selectedMesh.id}'].mesh-name`).addClass('list-mesh-selected')

      selectedMesh.name = selectedMesh.name.toUpperCase()

      $("#selected-mesh-name").val(selectedMesh.name)
      $("#selected-mesh-name").attr('data-id', selectedMesh.id)

      $("#selected-mesh-text").val(selectedMesh.text ?? '')
      $("#selected-mesh-text").attr('data-id', selectedMesh.id)

      this.refreshActionList()

      $("#selected-locket-container").hide()
      $("#selected-mesh-container").show()

      this.fullRefreshCanvasGraphics()
    }
  }

  // TOOLBAR
  refreshToolbar() {
    var clone = this
    $(".menu-icons-center-container > .toolbar-icon").each(function() {
      $(this).removeClass('toolbar-select')
      if ($(this).hasClass(`${clone.mouse.mode}`)) $(this).addClass('toolbar-select')
    });
  }

  // MOVE 3D
  lookMouseApi() {
    // MOUSE 3D VIEW SCREENLOCK MOVE
    document.body.requestPointerLock = document.body.requestPointerLock || document.body.mozRequestPointerLock || document.body.webkitRequestPointerLock;

    // Screen Click
    $("#screen-canvas").on('click', () => {
      this.selectedView = "screen-canvas"
      $("#screen-canvas").css('border-color', 'blue')

      this.fullRefreshCanvasGraphics()
      document.body.requestPointerLock()
    });

    $("#menu-top, #menu-right").on('click', () => {
      // remove new triange if active
      this.resetMouseAddTri()
      
      this.fullRefreshCanvasGraphics()
    });

    document.counter = 0

    document.addEventListener('mousemove', async (event) => {
      if (document.pointerLockElement == document.body) {        
        // console.log("Elmozdulás X:", event.movementX, "Elmozdulás Y:", event.movementY);

        if (this.graph.fXaw - event.movementY*0.01 > -1.5 && this.graph.fXaw - event.movementY*0.01 < 1.5) this.graph.fXaw -= event.movementY*0.01;
        this.graph.fYaw += event.movementX*0.01

        if (document.waitTime) return;

        document.waitTime = setTimeout(() => { document.waitTime = null }, 20)
        if (!this.graph.options3D.realtime) await this.refreshScreen();
      }
    });

    // END POINTER CLICK (ESC)
    document.addEventListener('pointerlockchange', function() {
      if (document.pointerLockElement == document.body) {
        // console.log("Pointer lock aktív")
      } else {
        // console.log("Pointer lock megszűnt")
        document.activeElement.blur()
        this.selectedView = null
        $("#screen-canvas").css('border-color', 'gray')
      }
    });

    window.addEventListener("resize", () => {
      this.fullRefreshCanvasGraphics()
    });
  }

  recursiveDrawMeshs(mesh, view, color, lineWidth) {
    let meshData = this.map.data[this.map.aid].find(mapMesh => mapMesh.id === mesh.id)
    if (meshData == null) return;
    $(`.mesh-name[data-id=${mesh.id}]`).addClass("child-style")
    
    if (meshData.tris.length > 0 && Array.isArray(meshData.tris)) {
      meshData.tris.forEach(tri => {
        this.drawViewTriangeAction(view, color, lineWidth, tri.p[0][view.vX], tri.p[0][view.vY], tri.p[1][view.vX], tri.p[1][view.vY], tri.p[2][view.vX], tri.p[2][view.vY])
      });
    }

    if (Array.isArray(mesh.child) && mesh.child.length > 0) {
      mesh.child.forEach(child => {
        this.recursiveDrawMeshs(child, view, color, lineWidth)
      });
    }
  }

  isTriangleOnScreen(vertices, screenWidth, screenHeight) {
    const screenRect = { x1: 0, y1: 0, x2: screenWidth, y2: screenHeight }
    // Ellenőrizzük, hogy a pontok bármelyike a képernyőn van-e
    for (const { x, y } of vertices) {
      if (x >= screenRect.x1 && x <= screenRect.x2 && y >= screenRect.y1 && y <= screenRect.y2) {
        return true;
      }
    }
    // Ellenőrizzük, hogy a háromszög élei metszenek-e a képernyő szélével
    const edges = [
      [vertices[0], vertices[1]],
      [vertices[1], vertices[2]],
      [vertices[2], vertices[0]],
    ];

    for (const [p1, p2] of edges) {
      if (this.lineIntersectsRect(p1, p2, screenRect)) {
        return true;
      }
    }
    return false; // Ha semmi nem talál, a háromszög nem látszik
  }

  lineIntersectsRect(p1, p2, rect) {
    // Definiáljuk a téglalap éleit
    const rectEdges = [
      [{ x: rect.x1, y: rect.y1 }, { x: rect.x2, y: rect.y1 }], // Felső
      [{ x: rect.x2, y: rect.y1 }, { x: rect.x2, y: rect.y2 }], // Jobb
      [{ x: rect.x2, y: rect.y2 }, { x: rect.x1, y: rect.y2 }], // Alsó
      [{ x: rect.x1, y: rect.y2 }, { x: rect.x1, y: rect.y1 }], // Bal
    ];

    for (const [q1, q2] of rectEdges) {
      if (this.linesIntersect(p1, p2, q1, q2)) {
        return true;
      }
    }
    return false;
  }

  linesIntersect(p1, p2, q1, q2) {
    // Ellenőrizzük, hogy a két egyenes szakasz metszi-e egymást
    const orientation = (a, b, c) => (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
    const o1 = orientation(p1, p2, q1)
    const o2 = orientation(p1, p2, q2)
    const o3 = orientation(q1, q2, p1)
    const o4 = orientation(q1, q2, p2)

    if (o1 * o2 < 0 && o3 * o4 < 0) return true; // Átlépő orientációk
    return false; // Ha nincs metszés
  }

  drawViewTriangeAction(view, lineColor, lineWidth, p0vX, p0vY, p1vX, p1vY, p2vX, p2vY, selectedTriangle) {
    let p0X = view.posX + p0vX * view.ratio; let p0Y = view.posY + p0vY * view.ratio;
    let p1X = view.posX + p1vX * view.ratio; let p1Y = view.posY + p1vY * view.ratio;
    let p2X = view.posX + p2vX * view.ratio; let p2Y = view.posY + p2vY * view.ratio;

    const vertices = [
      { x: p0X, y: p0Y },
      { x: p1X, y: p1Y },
      { x: p2X, y: p2Y },
    ];

    if (this.isTriangleOnScreen(vertices, view.canvas.width, view.canvas.height)) {

      view.ctx.strokeStyle = lineColor
      view.ctx.lineWidth = lineWidth
      view.ctx.lineCap = 'round'
      view.ctx.lineJoin = 'round'

      view.ctx.beginPath()
      view.ctx.moveTo(p0X, p0Y)
      view.ctx.lineTo(p1X, p1Y)
      view.ctx.lineTo(p2X, p2Y)
      view.ctx.lineTo(p0X, p0Y)
      view.ctx.stroke()

      if (view.showDots) {
        const points = [[p0X, p0Y], [p1X, p1Y], [p2X, p2Y]]
        points.forEach((p, i) => {
          view.ctx.strokeStyle = 'deeppink'
          view.ctx.lineWidth = 2
          if (selectedTriangle && this.mouse.modePoint && this.mouse.modePoint == String(i)) {
            view.ctx.strokeStyle = 'lime'
            view.ctx.lineWidth = 5
          }
          view.ctx.beginPath()
          view.ctx.arc(p[0], p[1], 1, 0, 2 * Math.PI)
          view.ctx.stroke()
        })
      }
    }
  }

  checkKeyboardInputs(event) {
    // AXIS VIEWS
    if (this.selectedView != 'screen-canvas' && this.selectedView != null && typeof this.selectedView != 'undefined') {

      // console.log(this.selectedView)

      if (this.keys['ArrowUp'] || this.keys['KeyW']) {
        // console.log('move up')
        this.views[this.selectedView].posY -= 25
        this.drawView(this.selectedView)

        event.preventDefault(); event.stopPropagation();
      }

      if (this.keys['ArrowDown'] || this.keys['KeyS']) {
        this.views[this.selectedView].posY += 25
        // console.log('move down')
        this.drawView(this.selectedView)
        event.preventDefault(); event.stopPropagation();
      }

      if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
        // console.log('move left')
        this.views[this.selectedView].posX -= 25
        this.drawView(this.selectedView)
        event.preventDefault(); event.stopPropagation();
      }

      if (this.keys['ArrowRight'] || this.keys['KeyD']) {
        // console.log('move right')
        this.views[this.selectedView].posX += 25
        this.drawView(this.selectedView)
        event.preventDefault(); event.stopPropagation();
      }

      if (this.keys['Escape']) {
        console.log('Move ESC')
        this.selectedView = null
        this.fullRefreshCanvasGraphics()
        event.preventDefault(); event.stopPropagation();
      }
    }
  }

  moveViewInputs(event) {
    if (this.keys['ArrowUp']) {
      // console.log('move up')
      this.graph.vCamera.y += this.options.moveScale
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['ArrowDown']) {
        // console.log('move down')
        this.graph.vCamera.y -= this.options.moveScale
        event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['ArrowLeft']) {
      // console.log('move left')
      this.graph.vCamera.x += this.options.moveScale
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['ArrowRight']) {
        // console.log('move right')
        this.graph.vCamera.x -= this.options.moveScale
        event.preventDefault(); event.stopPropagation();
    }

    // FPS move
    if (this.keys['KeyW'] && !this.keys['ShiftLeft']) {
      // console.log('move foward')
      let vForward = new Vec3D()
      vForward = this.graph.vector_Mul(this.graph.vLookDir, this.options.moveScale)

      this.graph.vCamera = this.graph.vector_Add(this.graph.vCamera, vForward)
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyS'] && !this.keys['ShiftLeft']) {
      // console.log('move back')
      let vForward = new Vec3D()
      vForward = this.graph.vector_Mul(this.graph.vLookDir, this.options.moveScale)

      this.graph.vCamera = this.graph.vector_Sub(this.graph.vCamera, vForward)
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyA'] && !this.keys['ShiftLeft']) {
      // console.log('turn left') // console.log(this.graph.fYaw)
      this.graph.fYaw -= this.options.rotateScale
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyD'] && !this.keys['ShiftLeft']) {
      // console.log('turn right') // console.log(this.graph.fYaw)
      this.graph.fYaw += this.options.rotateScale
      event.preventDefault(); event.stopPropagation();
    }

    // FPS SHIFT move
    if (this.keys['KeyW'] && this.keys['ShiftLeft']) {
      // console.log('up')
      this.graph.vCamera.y += this.options.moveScale
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyS'] && this.keys['ShiftLeft']) {
      // console.log('down')
      this.graph.vCamera.y -= this.options.moveScale
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyR'] && !this.keys['ShiftLeft']) {
      // console.log('SEE UP') // console.log(this.graph.fXaw)
      if (this.graph.fXaw - this.options.rotateScale > -1.5 && this.graph.fXaw - this.options.rotateScale < 1.5) this.graph.fXaw -= this.options.rotateScale;
      event.preventDefault(); event.stopPropagation();
    }

    if (this.keys['KeyF'] && !this.keys['ShiftLeft']) {
      // console.log('SEE DOWN') // console.log(this.graph.fXaw)
      if (this.graph.fXaw + this.options.rotateScale > -1.5 && this.graph.fXaw + this.options.rotateScale < 1.5) this.graph.fXaw += this.options.rotateScale;
      event.preventDefault(); event.stopPropagation();
    }

    //---

    if (this.keys['Digit1']) {
      // console.log('1 gomb')
    }

    if (this.keys['Escape']) {
      console.log('ESC');
      this.selectedView = null
      this.fullRefreshCanvasGraphics()
      event.preventDefault(); event.stopPropagation();
    }
  }

  // REFRESH GRAPHICS
  async fullRefreshCanvasGraphics() {
    this.objectNameAndTextInfo()
    this.refreshToolbar()
    this.refresViewSize() // full screen or not
    if (this.views) {
      Object.entries(this.views).forEach(([name, value]) => {
        let borderColor = (name == this.selectedView) ? 'blue' : 'gray';
        $(`#${name}`).css('border-color', borderColor)
        this.drawView(name)
      });
      await this.refreshScreen()
    }
  }

  // DRAW GRAPHICS
  refreshScreen = async () => { 
    this.graph.clearScreen(this.graph.screenCanvas, this.graph.screenCtx)
    this.graph.buffer.fill(0)         // CLEAR memoryCanvas
    this.graph.depthBuffer.fill(0)    // DELETE Depth Buffer

    this.graph.movePlayerInMatrix()

    await this.graph.renderScreen()

    // RAJZOLJUK A KIVÁLASZTOTT HÁROMSZÖGET IS MÉG IDE
    if (this.mouse.selectedTri && Object.keys(this.mouse.selectedTri).length > 0) await this.graph.drawSelectedTri(this.mouse.selectedTri);

    this.graph.memoryCtx.putImageData(this.graph.screenData, 0, 0)

    this.graph.infoTable()

    this.graph.screenCtx.drawImage(this.graph.memoryCanvas, 0, 0, this.graph.screenCanvas.width, this.graph.screenCanvas.height)
  }

  // DRAW
  drawView(name) {
    let view = this.views[name];
    if (view) {
      view.ctx.clearRect(0, 0, view.canvas.width, view.canvas.height)

      // Koordinátarendszer mentése és tükrözés beállítása
      view.ctx.save()
      view.ctx.translate(view.canvas.width / 2, view.canvas.height / 2)
      view.ctx.scale(-1, -1)
      view.ctx.translate(-view.canvas.width / 2, -view.canvas.height / 2)
      // --

      const space = (view.ratio / view.frequent < 1) ? 1 : view.ratio / view.frequent

      const worldUnit = (view.ratio / view.frequent < 1)
      ? (1 / view.ratio)          // 1px clamp eset
      : (1 / view.frequent)       // normál eset

      $(`.data-grid-value[data-name='${view.name}']`).attr('data-space', space).attr('data-worldunit', worldUnit).html(`${worldUnit.toFixed(5)}`);

      // DRAW GRID
      if (view.showGrid) {
        view.ctx.strokeStyle = 'rgba(128, 128, 128, 0.2)'; view.ctx.lineWidth = 1;

        const startX = Math.floor(-view.posX / space) * space + view.posX
        const startY = Math.floor(-view.posY / space) * space + view.posY

        for (let x = startX; x < view.canvas.width; x += space) {
          view.ctx.beginPath()
          view.ctx.moveTo(x, 0)
          view.ctx.lineTo(x, view.canvas.height)
          view.ctx.stroke()
        }

        for (let y = startY; y < view.canvas.height; y += space) {
          view.ctx.beginPath()
          view.ctx.moveTo(0, y)
          view.ctx.lineTo(view.canvas.width, y)
          view.ctx.stroke()
        }
      }

      // DRAW ALL OBJECTS
      const selectedFrame = this.map.animationState ? this.map.animationState : this.map.data[this.map.aid];

      for (let i = 0; i < selectedFrame.length; i++) {
        let mesh = selectedFrame[i];

        let strucSelected = this.findMeshById(this.map.structure, mesh.id);      
        if (!strucSelected) continue;

        if (strucSelected.visible == null) strucSelected.visible = 1;
        if (strucSelected.visible !== 0 && strucSelected.visible !== 1) strucSelected.visible = 1;
        
        // JUMP MESH WHEN NOT VISIBLE
        if (strucSelected.visible == 0) {
          const hiddenIds = this.getAllMeshTreeIds(strucSelected);
          while (i + 1 < selectedFrame.length && hiddenIds.includes(selectedFrame[i + 1].id)) { i++; }
          continue;
        }

        let lineColor = mesh.lineColor; let lineWidth = 1;

        mesh.tris.forEach(tri => {
          this.drawViewTriangeAction(view, lineColor, lineWidth, tri.p[0][view.vX], tri.p[0][view.vY], tri.p[1][view.vX], tri.p[1][view.vY], tri.p[2][view.vX], tri.p[2][view.vY])
        });
      }

      // SELECTED TRIANGLE DRAW
      if (this.mouse.selectedTri && this.mouse.selectedTri.id) {
        let selectTri = this.mouse.selectedTri
        var lineWidth = 3

        // DRAW LOCKET IF HAVE
        if (selectTri?.locket) {
          let locketTriangle = selectedFrame.flatMap(obj => obj.tris).find(triangle => triangle.id == selectTri.locket)
          this.drawViewTriangeAction(view, 'white', lineWidth, locketTriangle.p[0][view.vX], locketTriangle.p[0][view.vY], locketTriangle.p[1][view.vX], locketTriangle.p[1][view.vY], locketTriangle.p[2][view.vX], locketTriangle.p[2][view.vY], true)
        }
        // DRAW TRIANGLE
        this.drawViewTriangeAction(view, 'white', lineWidth, selectTri.p[0][view.vX], selectTri.p[0][view.vY], selectTri.p[1][view.vX], selectTri.p[1][view.vY], selectTri.p[2][view.vX], selectTri.p[2][view.vY], true)
      }

      // SELECTED MASH DRAW
      if (this.mouse.selectedMeshId && !this.mouse.selectedTri) {
        let selectedMesh = this.findMeshById(this.map.structure, this.mouse.selectedMeshId)

        if (selectedMesh) {
          var lineWidth = 3
          // IF VISIBLE
          if (selectedMesh.visible) {
            this.recursiveDrawMeshs(selectedMesh, view, 'white', lineWidth)
          }
        }
      }

      // TRIANGLE: WHEN DRAW: HELP POINT AND HELP LINE
      if (this.mouse.addTri.mode && this.mouse.addTri.count > 0) {
        let np0X = view.posX + this.mouse.addTri.cords[0][view.vX] * view.ratio;
        let np0Y = view.posY + this.mouse.addTri.cords[0][view.vY] * view.ratio;

        // point
        view.ctx.fillStyle = 'purple'
        view.ctx.beginPath()
        view.ctx.arc(np0X, np0Y, 3, 0, 2 * Math.PI)
        view.ctx.fill()
      }

      if (this.mouse.addTri.mode && this.mouse.addTri.count == 2) {
        let actPoint = this.mouse.addTri.count - 1
        let prewPoint = this.mouse.addTri.count - 2

        let np0X = view.posX + this.mouse.addTri.cords[prewPoint][view.vX] * view.ratio; let np0Y = view.posY + this.mouse.addTri.cords[prewPoint][view.vY] * view.ratio;
        let np1X = view.posX + this.mouse.addTri.cords[actPoint][view.vX] * view.ratio; let np1Y = view.posY + this.mouse.addTri.cords[actPoint][view.vY] * view.ratio;

        // line
        view.ctx.strokeStyle = 'white'
        view.ctx.lineWidth = 3
        view.ctx.beginPath()
        view.ctx.moveTo(np0X, np0Y)
        view.ctx.lineTo(np1X, np1Y)
        view.ctx.stroke()
        // point
        view.ctx.fillStyle = 'purple'
        view.ctx.beginPath()
        view.ctx.arc(np1X, np1Y, 3, 0, 2 * Math.PI)
        view.ctx.fill()
      }

      // RECTANGLE: WHEN DRAW: HELP POINT
      if (this.mouse.addRec.mode && this.mouse.addRec.count > 0) {
        let np0X = view.posX + this.mouse.addRec.cords[0][view.vX] * view.ratio
        let np0Y = view.posY + this.mouse.addRec.cords[0][view.vY] * view.ratio

        view.ctx.fillStyle = 'orange'
        view.ctx.beginPath()
        view.ctx.arc(np0X, np0Y, 3, 0, 2 * Math.PI)
        view.ctx.fill()
      }

      // POS FULL AXIS ORIGO
      view.ctx.fillStyle = 'green';
      view.ctx.beginPath(); view.ctx.arc(view.posX, view.posY, 3, 0, 2 * Math.PI); view.ctx.fill();

      // IF NOT HAVE ORIGO IN OLD MAPS CREATE
      if (!this.options.origo) this.options.origo = new Vec3D(0,0,0);

      // POS OWN ORIGO
      let orX = view.posX + this.options.origo[view.vX] * view.ratio
      let orY = view.posY + this.options.origo[view.vY] * view.ratio
      view.ctx.fillStyle = 'red';
      view.ctx.beginPath(); view.ctx.arc(orX, orY, 4, 0, 2 * Math.PI); view.ctx.fill();

      // DRAW LIGHTS IN CANVAS
      if (this.map.lights) {
        if (this.options.showAllLights) {
          this.map.lights.forEach(light => {
            if (light.visible) {
              let orX = view.posX + light.p[view.vX] * view.ratio
              let orY = view.posY + light.p[view.vY] * view.ratio
              view.ctx.fillStyle = `#${light.color}`
              let distance = (light.distance * view.ratio) / 10
              let intensity = light.intensity / 2
  
              // FILL
              let rgba = light.editcolor.replace("rgb", "rgba").replace(")", `, ${intensity})`);
              view.ctx.fillStyle = rgba
              view.ctx.beginPath(); view.ctx.arc(orX, orY, distance, 0, 2 * Math.PI); view.ctx.fill();
  
              // OUTLINE
              if(light.id == this.mouse?.selectedLightData.id) {
                view.ctx.lineWidth = 3; view.ctx.strokeStyle = 'white';
              } else {
                view.ctx.lineWidth = 1; view.ctx.strokeStyle = light.editcolor;
              }
              view.ctx.stroke()
            }
          });
        }
      }

      // DRAW BEINGS IN CANVAS
      if (this.map.beings) {
        if (this.options.showAllbeings) {
          this.map.beings.forEach(being => {
            if (being.visible) {
              being.ratio = parseFloat(being.ratio)

              if (!being.ratio) being.ratio = 1

              view.ctx.setLineDash([10, 4, 2, 4]) // line design

              view.ctx.beginPath()
              if (being.id == this.mouse.selectedBeingId) {
                view.ctx.fillStyle = being.editcolor
                view.ctx.strokeStyle = 'pink'
                view.ctx.lineWidth = 1
              } else {
                view.ctx.fillStyle = 'rgba(0,0,0,0)'
                view.ctx.strokeStyle = 'purple'
                view.ctx.lineWidth = 3
              }

              // DRAW BEING LINES
              being.boxlines.forEach(row => {
                view.ctx.beginPath()

                let beginXs = view.posX + (being.p[view.vX] + (row.from[view.vX] * being.ratio)) * view.ratio
                let beginYs = view.posY + (being.p[view.vY] + (row.from[view.vY] * being.ratio)) * view.ratio

                let beginXe = view.posX + (being.p[view.vX] + (row.to[view.vX] * being.ratio)) * view.ratio
                let beginYe = view.posY + (being.p[view.vY] + (row.to[view.vY] * being.ratio)) * view.ratio

                view.ctx.moveTo(beginXs, beginYs)
                view.ctx.lineTo(beginXe, beginYe)
                view.ctx.stroke()
              });
            }
          });
        }
      }

      //---

      view.ctx.restore() // Eredeti koordinátarendszer visszaállítása

      // Információk kirajzolása (nem tükrözve)
      view.ctx.fillStyle = 'rgb(255, 255, 255)'
      view.ctx.font = '16px Arial'
      view.ctx.textAlign = 'left'
      view.ctx.fillText(`${view.vX.toUpperCase()} / ${view.vY.toUpperCase()}`, 5, 17)
    }
  }

  //-- AJAX
  async fetchData(data, originaldata) {
    try {
      const response = await $.ajax({
        url: 'editor.php',
        type: 'POST',
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        data: data,
      });
      return originaldata ? response : JSON.parse(response);
    } catch (error) {
      // console.error("Hiba történt:", error);
    }
  }
  
  async fetchDataFile(data, originaldata) {
    try {
      const response = await $.ajax({
        url: 'editor.php',
        type: 'POST',
        data: data,
        cache: false,
        contentType: false,
        processData: false
      });
      return originaldata ? response : JSON.parse(response);
    } catch (error) {
      // console.error("Hiba történt:", error);
    }
  }
}

const editor = new Editor()
