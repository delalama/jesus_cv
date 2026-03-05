(() => {
  const STORAGE_KEY = "cvLang";
  const LANG_PARAM = "lang";
  const pageId = document.body.dataset.pageId;
  const roleNode = document.getElementById("cv-role");
  const contactsNode = document.getElementById("cv-contacts");
  const sectionsNode = document.getElementById("cv-sections");
  const buttons = Array.from(document.querySelectorAll(".lang-btn"));
  const pdfButtons = Array.from(document.querySelectorAll('[data-action="download-pdf"]'));
  const htmlLangByLang = { cast: "es", eng: "en", mall: "ca" };
  const cache = new Map();
  let renderVersion = 0;
  const preloaded = window.__CV_I18N || {};

  if (!pageId || !roleNode || !contactsNode || !sectionsNode || !buttons.length) {
    return;
  }

  const availableLangs = new Set(buttons.map((button) => button.dataset.setLang).filter(Boolean));

  const clearNode = (node) => {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  };

  const createTextList = (items) => {
    const list = document.createElement("ul");
    for (const item of items) {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    }
    return list;
  };

  const getYouTubeId = (url) => {
    if (!url) {
      return null;
    }

    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^www\./, "");
      const parts = parsed.pathname.split("/").filter(Boolean);

      if (host === "youtu.be" && parts[0]) {
        return parts[0];
      }

      if (host === "youtube.com" || host === "m.youtube.com") {
        if (parts[0] === "watch") {
          return parsed.searchParams.get("v");
        }
        if (parts[0] === "shorts" && parts[1]) {
          return parts[1];
        }
        if (parts[0] === "embed" && parts[1]) {
          return parts[1];
        }
      }
    } catch (_error) {
      // Invalid URL.
    }

    return null;
  };

  const createVideoCard = (item) => {
    const videoId = getYouTubeId(item.url);
    if (!videoId) {
      return null;
    }

    const card = document.createElement("article");
    card.className = "video-card";

    const playerWrap = document.createElement("div");
    playerWrap.className = "video-player-wrap";

    const launch = document.createElement("button");
    launch.type = "button";
    launch.className = "video-launch";
    launch.setAttribute("aria-label", `Play video: ${item.label || videoId}`);

    const thumb = document.createElement("img");
    thumb.className = "video-thumb";
    thumb.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    thumb.alt = item.label || "YouTube video thumbnail";
    thumb.loading = "lazy";

    const play = document.createElement("span");
    play.className = "video-play";
    play.textContent = "Play";

    launch.appendChild(thumb);
    launch.appendChild(play);

    launch.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.className = "video-frame";
      const qs = new URLSearchParams({
        autoplay: "1",
        rel: "0",
        modestbranding: "1",
        playsinline: "1"
      });
      if (window.location.protocol.startsWith("http")) {
        qs.set("origin", window.location.origin);
      }
      iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?${qs.toString()}`;
      iframe.title = item.label || "Embedded YouTube video";
      iframe.loading = "lazy";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      playerWrap.replaceChildren(iframe);
    });

    playerWrap.appendChild(launch);
    card.appendChild(playerWrap);

    if (item.label) {
      const caption = document.createElement("p");
      caption.className = "video-caption";
      caption.textContent = item.label;
      card.appendChild(caption);
    }

    const openYoutube = document.createElement("a");
    openYoutube.className = "video-fallback";
    openYoutube.href = item.url;
    openYoutube.target = "_blank";
    openYoutube.rel = "noopener noreferrer";
    openYoutube.textContent = "Ver video en YouTube";
    card.appendChild(openYoutube);

    return card;
  };

  const renderContacts = (contacts) => {
    clearNode(contactsNode);
    for (const contact of contacts) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = `${contact.label}: `;
      li.appendChild(strong);

      if (contact.href) {
        const anchor = document.createElement("a");
        anchor.href = contact.href;
        anchor.textContent = contact.value;
        if (contact.href.startsWith("http")) {
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
        }
        li.appendChild(anchor);
      } else {
        li.appendChild(document.createTextNode(contact.value));
      }

      contactsNode.appendChild(li);
    }
  };

  const renderSections = (sections) => {
    clearNode(sectionsNode);

    for (const section of sections) {
      const title = document.createElement("h2");
      title.textContent = section.title;
      sectionsNode.appendChild(title);

      if (section.type === "timeline") {
        const timeline = document.createElement("div");
        timeline.className = "timeline";

        for (const item of section.items) {
          const article = document.createElement("article");
          const h3 = document.createElement("h3");
          h3.textContent = item.title;
          article.appendChild(h3);

          if (item.date) {
            const date = document.createElement("p");
            date.className = "date";
            date.textContent = item.date;
            article.appendChild(date);
          }

          article.appendChild(createTextList(item.bullets));
          timeline.appendChild(article);
        }

        sectionsNode.appendChild(timeline);
      }

      if (section.type === "list") {
        sectionsNode.appendChild(createTextList(section.items));
      }

      if (section.type === "paragraphs") {
        for (const paragraphText of section.items) {
          const paragraph = document.createElement("p");
          paragraph.textContent = paragraphText;
          sectionsNode.appendChild(paragraph);
        }
      }

      if (section.type === "links") {
        const list = document.createElement("ul");
        list.className = "links-list";
        for (const item of section.items) {
          const li = document.createElement("li");
          const anchor = document.createElement("a");
          anchor.href = item.url;
          anchor.textContent = item.label || item.url;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          li.appendChild(anchor);
          list.appendChild(li);
        }
        sectionsNode.appendChild(list);
      }

      if (section.type === "videos") {
        const grid = document.createElement("div");
        grid.className = "video-grid";

        for (const item of section.items) {
          const card = createVideoCard(item);
          if (card) {
            grid.appendChild(card);
          }
        }

        sectionsNode.appendChild(grid);
      }
    }
  };

  const getTranslation = async (lang) => {
    if (cache.has(lang)) {
      return cache.get(lang);
    }

    try {
      const response = await fetch(`intern/${pageId}/${lang}.json`);
      if (!response.ok) {
        throw new Error(`Could not load translation for ${pageId}/${lang}`);
      }

      const payload = await response.json();
      cache.set(lang, payload);
      return payload;
    } catch (_error) {
      const preloadedPage = preloaded[pageId];
      if (preloadedPage && preloadedPage[lang]) {
        cache.set(lang, preloadedPage[lang]);
        return preloadedPage[lang];
      }
      throw _error;
    }
  };

  const setButtonsState = (lang) => {
    for (const button of buttons) {
      const active = button.dataset.setLang === lang;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  };

  const updateLangInUrl = (lang) => {
    const url = new URL(window.location.href);
    url.searchParams.set(LANG_PARAM, lang);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const setLanguage = async (lang) => {
    if (!availableLangs.has(lang)) {
      return;
    }

    const version = ++renderVersion;

    try {
      const data = await getTranslation(lang);
      if (version !== renderVersion) {
        return;
      }
      roleNode.textContent = data.header.role;
      renderContacts(data.header.contacts);
      renderSections(data.sections);
      document.title = data.meta?.title || document.title;
      document.documentElement.lang = htmlLangByLang[lang] || "es";
      setButtonsState(lang);
      updateLangInUrl(lang);
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch (_error) {
        // Ignore storage restrictions.
      }
    } catch (_error) {
      // Keep current language rendering if loading fails.
    }
  };

  let initialLang = "cast";
  const urlLang = new URL(window.location.href).searchParams.get(LANG_PARAM);
  if (urlLang && availableLangs.has(urlLang)) {
    initialLang = urlLang;
  } else {
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY);
      if (savedLang && availableLangs.has(savedLang)) {
        initialLang = savedLang;
      }
    } catch (_error) {
      // Ignore storage restrictions.
    }
  }

  setLanguage(initialLang);

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const lang = button.dataset.setLang;
      if (lang) {
        setLanguage(lang);
      }
    });
  }

  for (const button of pdfButtons) {
    button.addEventListener("click", () => {
      window.print();
    });
  }
})();
