const tabs = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');
const evaluationHeadline = document.getElementById('evaluationHeadline');
const evaluationReason = document.getElementById('evaluationReason');
const closingRangeInput = document.getElementById('closingRange');
const riskError = document.getElementById('riskError');
const riskOutput = document.getElementById('riskOutput');
const totalRiskBanner = document.getElementById('totalRiskBanner');

const holdings = [];

function switchTab(targetId) {
  tabContents.forEach((section) => section.classList.remove('active'));
  tabs.forEach((btn) => btn.classList.remove('active'));
  document.getElementById(targetId).classList.add('active');
  document.querySelector(`.tab-button[data-tab="${targetId}"]`).classList.add('active');
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

function formatCurrencyKR(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return `${Number(value).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}원`;
}

function evaluatePreTrade() {
  const closingDirection = document.querySelector('input[name="closingDirection"]:checked');
  const volumeLevel = document.querySelector('input[name="volumeLevel"]:checked');
  const closingRange = parseFloat(closingRangeInput.value);

  if (!closingDirection || !volumeLevel || Number.isNaN(closingRange)) {
    evaluationHeadline.textContent = '중립';
    evaluationReason.textContent = '마감 방향, closing range, 거래량 옵션을 모두 입력해주세요.';
    return;
  }

  if (closingRange < 0 || closingRange > 100) {
    evaluationHeadline.textContent = '중립';
    evaluationReason.textContent = 'Closing range는 0~100 사이 값으로 입력해주세요.';
    return;
  }

  const direction = closingDirection.value;
  const volume = volumeLevel.value;

  let verdict = '중립';
  let reason = '규정된 조합에 맞지 않아 중립으로 분류했습니다.';

  if (direction === 'up') {
    if (closingRange >= 50) {
      verdict = '건설적';
      reason = '상승 마감이며 closing range가 50% 이상입니다. 거래량 조건과 무관하게 건설적입니다.';
    } else if (closingRange < 50 && (volume === 'average' || volume === 'above')) {
      verdict = '비건설적';
      reason = '상승 마감이지만 closing range가 50% 미만이고 거래량이 평균 이상이어서 비건설적으로 분류했습니다.';
    }
  } else if (direction === 'down') {
    if (volume === 'below') {
      verdict = '건설적';
      reason = '하락 마감이지만 거래량이 평균 이하로 감소해 건설적입니다.';
    } else if (closingRange < 50 && volume === 'above') {
      verdict = '비건설적';
      reason = '하락 마감에 closing range 50% 미만, 거래량이 평균 이상으로 비건설적입니다.';
    }
  }

  evaluationHeadline.textContent = verdict;
  evaluationReason.textContent = reason;
}

function updateStopInputs() {
  const mode = document.querySelector('input[name="stopMode"]:checked').value;
  const stopPriceInput = document.getElementById('stopPrice');
  const stopPercentInput = document.getElementById('stopPercent');

  const isPriceMode = mode === 'price';
  stopPriceInput.disabled = !isPriceMode;
  stopPercentInput.disabled = isPriceMode;
  if (isPriceMode) {
    stopPercentInput.value = '';
  } else {
    stopPriceInput.value = '';
  }
}

function calculateRisk() {
  riskError.style.display = 'none';
  const totalCapital = parseFloat(document.getElementById('totalCapital').value);
  const riskPercent = parseFloat(document.getElementById('riskPercent').value);
  const entryPrice = parseFloat(document.getElementById('entryPrice').value);
  const stopMode = document.querySelector('input[name="stopMode"]:checked').value;
  const stopPriceInput = document.getElementById('stopPrice');
  const stopPercentInput = document.getElementById('stopPercent');

  if ([totalCapital, riskPercent, entryPrice].some((v) => Number.isNaN(v))) {
    riskError.textContent = '총 투자금, 리스크 %, 진입 가격을 모두 입력해주세요.';
    riskError.style.display = 'block';
    return;
  }

  const L = totalCapital * (riskPercent / 100);
  let stopPrice = null;

  if (stopMode === 'percent') {
    const stopPercent = parseFloat(stopPercentInput.value);
    if (Number.isNaN(stopPercent)) {
      riskError.textContent = '손절 비율(%)을 입력해주세요.';
      riskError.style.display = 'block';
      return;
    }
    stopPrice = entryPrice * (1 - stopPercent / 100);
  } else {
    stopPrice = parseFloat(stopPriceInput.value);
    if (Number.isNaN(stopPrice)) {
      riskError.textContent = '손절 가격(원)을 입력해주세요.';
      riskError.style.display = 'block';
      return;
    }
  }

  const riskPerShare = entryPrice - stopPrice;
  if (riskPerShare <= 0) {
    riskError.textContent = '손절 가격/비율을 확인해주세요. 손절가는 진입가보다 낮아야 합니다.';
    riskError.style.display = 'block';
    return;
  }

  const shares = Math.floor(L / riskPerShare);
  const totalBuy = shares * entryPrice;
  const profit2R = 2 * L;
  const profit3R = 3 * L;
  const targetPrice2R = entryPrice + 2 * riskPerShare;
  const targetPrice3R = entryPrice + 3 * riskPerShare;

  const results = [
    `최대 손실 금액(원): ${formatCurrencyKR(L)}`,
    `매수할 주식 수: ${Number.isNaN(shares) ? '-' : shares.toLocaleString('ko-KR')}주`,
    `총 매수 금액(원): ${formatCurrencyKR(totalBuy)}`,
    `2R 목표 수익(원): ${formatCurrencyKR(profit2R)}`,
    `2R 목표가: ${targetPrice2R.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}`,
    `3R 목표 수익(원): ${formatCurrencyKR(profit3R)}`,
    `3R 목표가: ${targetPrice3R.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}`,
  ];

  riskOutput.innerHTML = results.map((item) => `<li class="output-item">${item}</li>`).join('');
}

function renderPortfolio() {
  const tbody = document.querySelector('#portfolioTable tbody');
  const totalCapital = parseFloat(document.getElementById('portfolioCapital').value);
  let totalRisk = 0;

  tbody.innerHTML = '';

  holdings.forEach((stock) => {
    const weight = totalCapital > 0 ? (stock.investAmount / totalCapital) * 100 : 0;
    const stopPercentDisplay = stock.stopPercent !== null ? `${stock.stopPercent}%` : '-(입력 필요)';
    const maxLoss = stock.stopPercent !== null ? stock.investAmount * (stock.stopPercent / 100) : null;
    const profit2R = maxLoss !== null ? 2 * maxLoss : null;
    const profit3R = maxLoss !== null ? 3 * maxLoss : null;

    if (maxLoss !== null) {
      totalRisk += maxLoss;
    }

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${stock.name}</td>
      <td>${stock.entryDate || '-'}</td>
      <td>${stock.edgeRank}</td>
      <td>${stock.entryStrategy}</td>
      <td>${formatCurrencyKR(stock.investAmount)}</td>
      <td>${weight.toFixed(2)}</td>
      <td>${stopPercentDisplay}</td>
      <td>${formatCurrencyKR(maxLoss)}</td>
      <td>${formatCurrencyKR(profit2R)}</td>
      <td>${formatCurrencyKR(profit3R)}</td>
    `;
    tbody.appendChild(row);
  });

  const riskPercent = totalCapital > 0 ? (totalRisk / totalCapital) * 100 : 0;
  totalRiskBanner.textContent = `현재 계좌 총 리스크: ${formatCurrencyKR(totalRisk)} (${riskPercent.toFixed(1)}%)`;
}

function addStock() {
  const name = document.getElementById('stockName').value.trim();
  const entryDate = document.getElementById('entryDate').value;
  const investAmount = parseFloat(document.getElementById('investAmount').value);
  const stopPriceValue = document.getElementById('portfolioStopPrice').value;
  const stopPrice = stopPriceValue === '' ? null : parseFloat(stopPriceValue);
  const stopPercentValue = document.getElementById('portfolioStopPercent').value;
  const stopPercent = stopPercentValue === '' ? null : parseFloat(stopPercentValue);
  const edgeRank = document.getElementById('edgeRank').value;
  const entryStrategy = document.getElementById('entryStrategy').value;
  const setupType = document.getElementById('setupType').value;

  if (!name || Number.isNaN(investAmount)) {
    alert('종목명과 투입 금액을 입력해주세요.');
    return;
  }

  holdings.push({
    name,
    entryDate,
    investAmount,
    stopPrice: Number.isNaN(stopPrice) ? null : stopPrice,
    stopPercent: Number.isNaN(stopPercent) ? null : stopPercent,
    edgeRank,
    entryStrategy,
    setupType,
  });

  renderPortfolio();

  document.getElementById('stockName').value = '';
  document.getElementById('entryDate').value = '';
  document.getElementById('investAmount').value = '';
  document.getElementById('portfolioStopPrice').value = '';
  document.getElementById('portfolioStopPercent').value = '';
  document.getElementById('edgeRank').value = 'S';
  document.getElementById('entryStrategy').selectedIndex = 0;
  document.getElementById('setupType').selectedIndex = 0;
}

function init() {
  document.getElementById('evaluateButton').addEventListener('click', evaluatePreTrade);
  document.querySelectorAll('input[name="stopMode"]').forEach((radio) => {
    radio.addEventListener('change', updateStopInputs);
  });
  document.getElementById('riskCalcButton').addEventListener('click', calculateRisk);
  document.getElementById('addStockButton').addEventListener('click', addStock);
  document.getElementById('portfolioCapital').addEventListener('input', renderPortfolio);
}

document.addEventListener('DOMContentLoaded', init);
