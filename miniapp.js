"use strict";

// On GitHub Pages, put the public HTTPS address of the Mini App server here.
const API_ORIGIN = "https://556e1eec6504ff.app.lhr.life";

const app = window.Telegram?.WebApp;
const notice = document.getElementById("notice");
const overview = document.getElementById("overview");
const refresh = document.getElementById("refresh");
const forecasts = document.getElementById("forecasts");
const formatPercent = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2, minimumFractionDigits: 2, signDisplay: "exceptZero"
});

function showNotice(message) {
  overview.hidden = true;
  forecasts.replaceChildren();
  notice.textContent = message;
  notice.hidden = false;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function display(data) {
  document.getElementById("analysis").textContent = data.last_analysis
    ? `Последний анализ — ${data.last_analysis}` : "Первый анализ ещё не завершён.";
  document.getElementById("total").textContent = data.counts.all_forecasts;
  document.getElementById("checked").textContent = data.counts.checked;
  document.getElementById("correct").textContent = data.counts.correct;
  forecasts.replaceChildren();
  for (const entry of data.forecasts) {
    const row = element("li", "", "forecast");
    const header = element("div", "", "forecast-head");
    const closed = entry.signed !== null;
    header.append(
      element("strong", `№${entry.number} · ${entry.asset}/USDT`),
      element("span", entry.side)
    );
    row.append(header, element("p", `Цена отсчёта — ${entry.reference_at}`, "forecast-time"));
    if (closed) {
      const cls = entry.signed > 0 ? "positive" : entry.signed < 0 ? "negative" : "";
      row.append(element("p", `${formatPercent.format(entry.signed)}% по направлению прогноза`, cls));
    } else {
      row.append(element("p", `Ожидаем итог за ${entry.end_at}`));
    }
    forecasts.append(row);
  }
  if (data.forecasts.length === 0) forecasts.append(element("li", "Прогнозов ещё не было."));
  notice.hidden = true;
  overview.hidden = false;
}

async function load() {
  if (!app?.initData) return;
  if (!API_ORIGIN && window.location.hostname.endsWith(".github.io")) {
    showNotice("Сервер прогнозов ещё не подключён.");
    return;
  }
  refresh.disabled = true;
  try {
    const requestUrl = new URL("/api/overview", API_ORIGIN || window.location.origin);
    if (API_ORIGIN && (requestUrl.protocol !== "https:" || requestUrl.username || requestUrl.password)) {
      showNotice("Для сервера прогнозов нужен HTTPS-адрес.");
      return;
    }
    const response = await fetch(requestUrl, {
      method: "POST",
      headers: { Authorization: `tma ${app.initData}` },
      cache: "no-store",
      credentials: "omit",
      redirect: "error"
    });
    if (response.status === 401) {
      showNotice("Проверка входа не прошла. Закрой Mini App и открой его заново из Telegram.");
    } else if (response.status === 403) {
      showNotice("Доступ к прогнозам открыт только владельцу бота.");
    } else if (response.ok) {
      display(await response.json());
    } else {
      showNotice("Данные бота сейчас недоступны.");
    }
  } catch {
    showNotice("Не удалось подключиться к CryptoFuture.");
  } finally {
    refresh.disabled = false;
  }
}

if (app?.initData) {
  notice.textContent = "Проверяем доступ…";
  app.ready();
  refresh.addEventListener("click", load);
  load();
}
