/**
 * ChromePluginPet - Home Page Logic
 * Refactored for clarity and maintainability.
 */

// --- Configuration ---
const CONFIG = {
  PET_SIZE: 50,
  FALL_DURATION: 600,
  WANDER_CHANCE: 0.6,
  UPDATE_INTERVAL_MIN: 3000,
  UPDATE_INTERVAL_VAR: 3000,
  MAX_TOP_SITES: 10,
};

// --- UI Components ---

/**
 * Handles the clock and greeting logic.
 */
class Clock {
  constructor() {
    this.timeElement = document.getElementById('time');
    this.greetingElement = document.getElementById('greeting');
    this.init();
  }

  init() {
    setInterval(() => this.update(), 1000);
    this.update();
  }

  update() {
    const now = new Date();
    this.timeElement.textContent = now.toLocaleTimeString();

    const hours = now.getHours();
    if (hours < 12) this.greetingElement.textContent = 'Good Morning!';
    else if (hours < 18) this.greetingElement.textContent = 'Good Afternoon!';
    else this.greetingElement.textContent = 'Good Evening!';
  }
}

/**
 * Handles fetching and rendering Chrome Top Sites.
 */
class TopSites {
  constructor() {
    this.container = document.getElementById('top-sites');
    this.render();
  }

  render() {
    chrome.topSites.get((sites) => {
      this.container.innerHTML = '';
      sites.slice(0, CONFIG.MAX_TOP_SITES).forEach(site => {
        const link = this.createLink(site);
        this.container.appendChild(link);
      });
    });
  }

  createLink(site) {
    const link = document.createElement('a');
    link.href = site.url;
    link.className = 'link-card';
    link.title = site.title;
    link.textContent = site.title || site.url;
    return link;
  }
}

// --- Pet Logic ---

/**
 * Manages the Pet's state, movement, and interactions.
 */
class Pet {
  constructor() {
    this.el = document.getElementById('pet-character');
    this.ground = document.querySelector('.welcome-container');
    
    this.state = 'idle'; // 'wander', 'idle', 'dragged', 'falling'
    this.lastX = 0;
    
    this.init();
  }

  init() {
    this.lastX = this.snapToGroundCenter();
    this.setupEventListeners();
    this.startStateLoop();
  }

  // --- Positioning & Physics ---

  snapToGroundCenter() {
    const rect = this.ground.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const groundY = rect.top;
    
    this.setPos(centerX, groundY);
    return centerX;
  }

  setPos(x, y) {
    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
  }

  getPos() {
    return {
      x: parseFloat(this.el.style.left) || 0,
      y: parseFloat(this.el.style.top) || 0
    };
  }

  checkGround() {
    const rect = this.ground.getBoundingClientRect();
    const groundY = rect.top;
    var y = this.getPos().y;

    if (this.state === 'dragged') return;

    if (Math.floor(y) >= Math.floor(groundY)) {
      this.el.style.top = `${groundY}px`;
      if (this.state === 'falling') this.setState('idle');
      return
    }
    
    if (this.state !== 'falling') {
      this.setState('falling');
      this.startFalling();
    }
  }

  startFalling() {
    const startY = this.getPos().y;
    const startTime = performance.now();
    const groundY = this.ground.getBoundingClientRect().top;

    if (startY >= groundY) {
      this.setState('idle');
      return;
    }

    const easeInOutCubic = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const step = (currentTime) => {
      if (this.state !== 'falling') return;

      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / CONFIG.FALL_DURATION, 1);
      const easedProgress = easeInOutCubic(progress);

      const currentGroundY = this.ground.getBoundingClientRect().top;
      const currentY = startY + (currentGroundY - startY) * easedProgress;
      
      this.el.style.top = `${currentY}px`;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        this.el.style.top = `${currentGroundY}px`;
        this.setState('idle');
      }
    };
    requestAnimationFrame(step);
  }

  // --- Interaction Handlers ---

  setupEventListeners() {
    this.el.addEventListener('mousedown', () => this.onDragStart());
    window.addEventListener('mousemove', (e) => this.onDragMove(e));
    window.addEventListener('mouseup', () => this.onDragEnd());
    window.addEventListener('resize', () => this.checkGround());
  }

  onDragStart() {
    this.setState('dragged');
    this.el.classList.add('dragging');
    // Align pet center to click
    const { x, y } = this.getPos();
    this.setPos(x, y);
  }

  onDragMove(e) {
    if (this.state === 'dragged') {
      this.setPos(e.clientX, e.clientY);
    }
  }

  onDragEnd() {
    if (this.state === 'dragged') {
      this.el.classList.remove('dragging');
      this.setState('idle');
      this.checkGround();
    }
  }

  // --- State Machine ---

  setState(newState) {
    this.state = newState;
  }

  logState(){
    const { x, y } = this.getPos();
    console.log(`(x,y): (${x},${y}), state: ${this.state}`);
  }

  startStateLoop() {
    const loop = () => {
      this.logState();
      this.checkGround();

      if (this.state !== 'dragged' && this.state !== 'falling') {
        this.decideNextAction();
      }

      const delay = CONFIG.UPDATE_INTERVAL_MIN + Math.random() * CONFIG.UPDATE_INTERVAL_VAR;
      setTimeout(loop, delay);
    };
    setTimeout(loop, 50);
  }

  decideNextAction() {
    const shouldWander = Math.random() < CONFIG.WANDER_CHANCE;
    this.setState(shouldWander ? 'wander' : 'idle');

    if (this.state === 'wander') {
      this.performWander();
    }
  }

  performWander() {
    const rect = this.ground.getBoundingClientRect();
    const newX = rect.left + Math.random() * rect.width;
    const groundY = rect.top;

    // Flip horizontally based on direction
    const direction = newX < this.lastX ? -1 : 1;
    this.el.style.transform = `translate(-50%, -100%) scaleX(${direction})`;

    this.setPos(newX, groundY);
    this.lastX = newX;
  }
}

// --- Initialization ---

document.addEventListener('DOMContentLoaded', () => {
  new Clock();
  new TopSites();
  new Pet();
  
  console.log('ChromePluginPet Home Page Initialized');
});

// Listener for external/storage events
chrome.storage.onChanged.addListener((changes, namespace) => {
  for (let [key, { oldValue, newValue }] of Object.entries(changes)) {
    console.log(`Storage key "${key}" changed:`, { oldValue, newValue });
  }
});
