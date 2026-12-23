/* Shared progressive enhancements. No remote services, storage or tracking. */
(() => {
  "use strict";
  const $ = (selector, base = document) => base.querySelector(selector);
  const $$ = (selector, base = document) => Array.from(base.querySelectorAll(selector));

  const menu = $(".menu");
  const header = $(".site-header");
  const nav = $(".main-nav");
  menu.hidden = false;
  function showMenu(show) {
    menu.setAttribute("aria-expanded", String(show));
    menu.setAttribute("aria-label", show ? "Close navigation" : "Open navigation");
    header.classList.toggle("expanded", show);
  }
  menu.addEventListener("click", () => {
    const open = !header.classList.contains("expanded");
    showMenu(open);
    if (open) $("a", nav).focus({preventScroll:true});
  });
  nav.addEventListener("click", () => showMenu(false));
  document.addEventListener("click", e => { if (!header.contains(e.target)) showMenu(false); });
  header.addEventListener("focusout", e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) showMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && header.classList.contains("expanded")) {
      showMenu(false);
      menu.focus();
    }
  });
  matchMedia("(min-width: 961px)").addEventListener("change", () => showMenu(false));
  document.documentElement.classList.add("enhanced");

  // Both sides of the comparison remain readable with scripting disabled.
  $$("[data-switch]").forEach(container => {
    const strip = $(".switch", container);
    const buttons = $$("button", strip);
    const panels = $$("[data-pane]", container);
    const select = index => {
      panels.forEach((panel,i) => {
        panel.hidden = i !== index;
        buttons[i].setAttribute("aria-pressed", String(i === index));
      });
    };
    buttons.forEach((button,i) => {
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const next = (i + buttons.length + (e.key === "ArrowRight" ? 1 : -1)) % buttons.length;
        select(next);
        buttons[next].focus();
      });
    });
    strip.hidden = false;
    select(0);
  });

  const contents = $$(".toc a");
  const homeWork = $("#work");
  const update = () => {
    if (contents.length) {
      const nearEnd = innerHeight + scrollY >= document.body.scrollHeight - 6;
      const active = nearEnd ? contents[contents.length - 1] :
        contents.filter(a => $(a.hash).getBoundingClientRect().top <= innerHeight * .35).pop() || contents[0];
      contents.forEach(a => {
        if (a === active) a.setAttribute("aria-current","location");
        else a.removeAttribute("aria-current");
      });
    }
    if (homeWork) {
      const links = $$("a",nav);
      const viewingWork = homeWork.getBoundingClientRect().top < innerHeight * .45;
      links[viewingWork ? 0 : 1].removeAttribute("aria-current");
      links[viewingWork ? 1 : 0].setAttribute("aria-current",viewingWork ? "location" : "page");
    }
  };
  if (homeWork || contents.length) {
    window.addEventListener("scroll",update,{passive:true});
    update();
  }

  // Copy on secure hosts or local files, with a manual selection fallback.
  $$(".copy").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", async () => {
      const target = button.dataset.email ? $(".address",button.closest(".direct")) :
        document.getElementById(button.dataset.target);
      const text = button.dataset.email || target.value;
      const status = $(".copy-status",button.closest(".direct, .audit-fallback"));
      const message = button.dataset.email ? "Email address copied." : "Request copied.";
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = message;
      } catch {
        if (target.select) target.select();
        else {
          const range = document.createRange();
          range.selectNodeContents(target);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        let copied = false;
        try { copied = document.execCommand("copy"); } catch {}
        status.textContent = copied ? message : "Text selected. Use your device’s Copy command.";
      }
    });
  });

  const form = $("#audit-form");
  if (!form) return;
  const product = $("#product");
  const concern = $("#concern");
  const error = $("#url-error");
  const fallback = $(".audit-fallback");
  form.hidden = false;
  form.addEventListener("input", () => {
    product.removeAttribute("aria-invalid");
    error.textContent = "";
    fallback.hidden = true;
    $(".copy-status",fallback).textContent = "";
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const input = product.value.trim();
    let url;
    try {
      if (!input || /\s/.test(input)) throw Error();
      url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : "https://" + input);
      if (!/^https?:$/.test(url.protocol) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
          url.username || url.password) throw Error();
    } catch {
      error.textContent = "Enter a public product link such as https://yourstore.com/products/bag.";
      product.setAttribute("aria-invalid","true");
      product.focus();
      return;
    }
    const subject = "Free CRO audit for " + url.hostname;
    let message = "Hi Raphael,\n\nPlease review this Shopify product page for a free CRO audit:\n" + url.href;
    if (concern.value.trim()) message += "\n\nMy main concern:\n" + concern.value.trim();
    message += "\n\nPlease send the findings to this email address. Thank you!";
    $("#prepared").value = message;
    fallback.hidden = false;
    const email = $(".address").textContent.trim();
    location.href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message);
  });
})();
