/**
 * CMS-СЛОЙ: применяет правки из админки к сайту.
 * Данные лежат в localStorage (ключ shanaurov-cms-v1), заполняются в admin/index.html.
 * Без правок сайт работает как обычно — этот скрипт ничего не меняет.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "shanaurov-cms-v1";

  function readData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function apply() {
    var data = readData();
    if (!data) return;

    var fields = data.fields || {};
    Object.keys(fields).forEach(function (key) {
      var value = fields[key];
      if (typeof value !== "string" || value === "") return;
      document.querySelectorAll('[data-cms="' + key + '"]').forEach(function (el) {
        if (el.getAttribute("data-cms-type") === "html") {
          el.innerHTML = value;
        } else {
          el.textContent = value;
        }
      });
    });

    var hrefs = data.hrefs || {};
    Object.keys(hrefs).forEach(function (key) {
      var value = hrefs[key];
      if (typeof value !== "string" || value === "") return;
      document.querySelectorAll('[data-cms-href="' + key + '"]').forEach(function (el) {
        if (key === "email") {
          el.setAttribute("href", "mailto:" + value.replace(/^mailto:/, ""));
        } else {
          el.setAttribute("href", value);
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }
})();