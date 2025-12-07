const tabs = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');

const tabInitializers = {
  'edge-checklist': initEdgeChecklist,
  'pre-trade': initPreTrade,
  setup: initSetup,
  'risk-calculator': initRiskCalculator,
  watchlist: initWatchlist,
};

function setActiveTab(targetId) {
  tabs.forEach((tab) => {
    const isActive = tab.dataset.target === targetId;
    tab.classList.toggle('active', isActive);
  });

  tabContents.forEach((section) => {
    const isActive = section.id === targetId;
    section.classList.toggle('active', isActive);
  });

  const initializer = tabInitializers[targetId];
  if (typeof initializer === 'function') {
    initializer();
  }
}

function initEdgeChecklist() {
  // TODO: Add checklist initialization logic here.
  console.debug('엣지 체크리스트 탭 초기화');
}

function initPreTrade() {
  // TODO: Add pre-trade validation logic here.
  console.debug('매매 전 최종 점검 탭 초기화');
}

function initSetup() {
  // TODO: Add setup tab logic here.
  console.debug('SET UP 탭 초기화');
}

function initRiskCalculator() {
  // TODO: Add risk calculator logic here.
  console.debug('리스크 관리 계산기 탭 초기화');
}

function initWatchlist() {
  // TODO: Add watchlist logic here.
  console.debug('종목 관리 탭 초기화');
}

function bindTabEvents() {
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setActiveTab(tab.dataset.target);
    });
  });
}

function initApp() {
  bindTabEvents();
  const defaultTab = document.querySelector('.tab-button.active');
  if (defaultTab) {
    setActiveTab(defaultTab.dataset.target);
  }
}

window.addEventListener('DOMContentLoaded', initApp);
