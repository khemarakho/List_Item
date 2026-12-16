(() => {
  const STORAGE_KEY = "list_table_maker_v1";
  const IDB_NAME = "ListTableMakerDB";
  const IDB_VERSION = 1;
  const STORE_CURRENT = "current";
  const STORE_SAVED = "savedLists";

  const HEADER_PRESETS = {
    bilingual: {
      index: "#",
      photo: "Photo / រូបភាព",
      name: "Name / ឈ្មោះ",
      qty: "Quantity / ចំនួន",
      inQty: "In / ចូល",
      outQty: "Out / ចេញ",
      remain: "Remain / នៅសល់",
      remark: "Remark / កំណត់សម្គាល់",
      total: "Total / សរុប",
    },
    en: {
      index: "#",
      photo: "Photo",
      name: "Name",
      qty: "Quantity",
      inQty: "In",
      outQty: "Out",
      remain: "Remain",
      remark: "Remark",
      total: "Total",
    },
    km: {
      index: "ល.រ",
      photo: "រូបភាព",
      name: "ឈ្មោះ",
      qty: "ចំនួន",
      inQty: "ចូល",
      outQty: "ចេញ",
      remain: "នៅសល់",
      remark: "កំណត់សម្គាល់",
      total: "សរុប",
    },
  };

  /** @type {{ title: string, lang: string, showIndex: boolean, showBorders: boolean, showTotal: boolean, headers: {index: string, photo: string, name: string, qty: string}, rows: Array<{id: string, name: string, qty: number, photo: string | null}> }} */
  let state = loadState();

  // DOM Elements
  const langSelect = document.getElementById("langSelect");
  const docTitleInput = document.getElementById("docTitleInput");
  const sheetTitleDisplay = document.getElementById("sheetTitleDisplay");
  const sheetDateDisplay = document.getElementById("sheetDateDisplay");
  const chkShowIndex = document.getElementById("chkShowIndex");
  const chkShowBorders = document.getElementById("chkShowBorders");
  const chkShowTotal = document.getElementById("chkShowTotal");
  const chkShowStock = document.getElementById("chkShowStock");
  const chkShowRemark = document.getElementById("chkShowRemark");
  const itemTable = document.getElementById("itemTable");
  const tableBody = document.getElementById("tableBody");
  const tableFoot = document.getElementById("tableFoot");
  const emptyState = document.getElementById("emptyState");
  const totalLabelCell = document.getElementById("totalLabelCell");
  const totalQtyCell = document.getElementById("totalQtyCell");
  const totalInCell = document.getElementById("totalInCell");
  const totalOutCell = document.getElementById("totalOutCell");
  const totalRemainCell = document.getElementById("totalRemainCell");

  const hdrIndex = document.getElementById("hdrIndex");
  const hdrPhoto = document.getElementById("hdrPhoto");
  const hdrName = document.getElementById("hdrName");
  const hdrQty = document.getElementById("hdrQty");
  const hdrIn = document.getElementById("hdrIn");
  const hdrOut = document.getElementById("hdrOut");
  const hdrRemain = document.getElementById("hdrRemain");
  const hdrRemark = document.getElementById("hdrRemark");

  const btnAddRow = document.getElementById("btnAddRow");
  const bulkPhotoInput = document.getElementById("bulkPhotoInput");
  const btnClearAll = document.getElementById("btnClearAll");
  const btnExportJpg = document.getElementById("btnExportJpg");
  const btnExportPdf = document.getElementById("btnExportPdf");
  const btnExportWord = document.getElementById("btnExportWord");
  const btnExportExcel = document.getElementById("btnExportExcel");
  const btnSaveList = document.getElementById("btnSaveList");
  const btnOpenSavedLists = document.getElementById("btnOpenSavedLists");
  const savedCountEl = document.getElementById("savedCount");
  const btnBackupJson = document.getElementById("btnBackupJson");
  const restoreJsonInput = document.getElementById("restoreJsonInput");
  const savedListsModal = document.getElementById("savedListsModal");
  const savedListsBody = document.getElementById("savedListsBody");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const btnCloseModalFooter = document.getElementById("btnCloseModalFooter");
  const btnNewBlankList = document.getElementById("btnNewBlankList");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function defaultState() {
    return {
      savedId: null,
      title: "Item List",
      lang: "bilingual",
      showIndex: true,
      showBorders: true,
      showTotal: true,
      showStock: true,
      showRemark: true,
      headers: {
        index: HEADER_PRESETS.bilingual.index,
        photo: HEADER_PRESETS.bilingual.photo,
        name: HEADER_PRESETS.bilingual.name,
        qty: HEADER_PRESETS.bilingual.qty,
        inQty: HEADER_PRESETS.bilingual.inQty,
        outQty: HEADER_PRESETS.bilingual.outQty,
        remain: HEADER_PRESETS.bilingual.remain,
        remark: HEADER_PRESETS.bilingual.remark,
      },
      rows: [
        { id: uid(), name: "Binder Clip", qty: 1, inQty: 0, outQty: 0, remark: "", photo: null },
        { id: uid(), name: "Highlighter", qty: 7, inQty: 0, outQty: 0, remark: "", photo: null },
        { id: uid(), name: "Paper Clips", qty: 1, inQty: 0, outQty: 0, remark: "", photo: null },
      ],
    };
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CURRENT)) {
          db.createObjectStore(STORE_CURRENT);
        }
        if (!db.objectStoreNames.contains(STORE_SAVED)) {
          db.createObjectStore(STORE_SAVED, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetCurrent() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CURRENT, "readonly");
      const req = tx.objectStore(STORE_CURRENT).get("active");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbSetCurrent(data) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CURRENT, "readwrite");
      tx.objectStore(STORE_CURRENT).put(data, "active");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGetAllSaved() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SAVED, "readonly");
      const req = tx.objectStore(STORE_SAVED).getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPutSaved(entry) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SAVED, "readwrite");
      tx.objectStore(STORE_SAVED).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDeleteSaved(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SAVED, "readwrite");
      tx.objectStore(STORE_SAVED).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rows)) {
          return { ...defaultState(), ...parsed };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return defaultState();
  }

  function saveState() {
    // Primary persistence in IndexedDB (supports large photo lists)
    idbSetCurrent(state).catch(() => {});
    // Lightweight mirror in localStorage when within quota
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // IndexedDB still stores full data even if localStorage quota is exceeded
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function formatDate() {
    return new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, maxDim = 900) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function processImageFile(file) {
    const raw = await readFileAsDataUrl(file);
    return compressImageDataUrl(raw);
  }

  function calcRemain(row) {
    return (Number(row.qty) || 0) + (Number(row.inQty) || 0) - (Number(row.outQty) || 0);
  }

  function createNumberStepper(row, field, onChange) {
    const control = document.createElement("div");
    control.className = "qty-control";

    const btnMinus = document.createElement("button");
    btnMinus.type = "button";
    btnMinus.className = "qty-btn";
    btnMinus.textContent = "−";

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "1";
    input.className = "qty-input";
    input.value = String(Number(row[field]) || 0);

    const btnPlus = document.createElement("button");
    btnPlus.type = "button";
    btnPlus.className = "qty-btn";
    btnPlus.textContent = "+";

    btnMinus.addEventListener("click", () => {
      row[field] = Math.max(0, (Number(row[field]) || 0) - 1);
      input.value = String(row[field]);
      onChange();
    });

    input.addEventListener("input", () => {
      const val = parseFloat(input.value);
      row[field] = Number.isFinite(val) && val >= 0 ? val : 0;
      onChange();
    });

    btnPlus.addEventListener("click", () => {
      row[field] = (Number(row[field]) || 0) + 1;
      input.value = String(row[field]);
      onChange();
    });

    control.append(btnMinus, input, btnPlus);
    return control;
  }

  function updateTotals() {
    const totalQty = state.rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
    const totalIn = state.rows.reduce((sum, r) => sum + (Number(r.inQty) || 0), 0);
    const totalOut = state.rows.reduce((sum, r) => sum + (Number(r.outQty) || 0), 0);
    const totalRemain = state.rows.reduce((sum, r) => sum + calcRemain(r), 0);

    totalQtyCell.textContent = String(totalQty);
    totalInCell.textContent = String(totalIn);
    totalOutCell.textContent = String(totalOut);
    totalRemainCell.textContent = String(totalRemain);

    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    totalLabelCell.textContent = preset.total;
  }

  function syncOptionsUI() {
    langSelect.value = state.lang;
    docTitleInput.value = state.title;
    sheetTitleDisplay.textContent = state.title.trim() || "Item List";
    sheetDateDisplay.textContent = formatDate();

    chkShowIndex.checked = state.showIndex;
    chkShowBorders.checked = state.showBorders;
    chkShowTotal.checked = state.showTotal;
    chkShowStock.checked = state.showStock !== false;
    chkShowRemark.checked = state.showRemark !== false;

    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    hdrIndex.value = state.headers.index ?? preset.index;
    hdrPhoto.value = state.headers.photo ?? preset.photo;
    hdrName.value = state.headers.name ?? preset.name;
    hdrQty.value = state.headers.qty ?? preset.qty;
    hdrIn.value = state.headers.inQty ?? preset.inQty;
    hdrOut.value = state.headers.outQty ?? preset.outQty;
    hdrRemain.value = state.headers.remain ?? preset.remain;
    hdrRemark.value = state.headers.remark ?? preset.remark;

    itemTable.classList.toggle("hide-index", !state.showIndex);
    itemTable.classList.toggle("hide-stock", state.showStock === false);
    itemTable.classList.toggle("hide-remark", state.showRemark === false);
    itemTable.classList.toggle("with-borders", state.showBorders);
    tableFoot.hidden = !state.showTotal || state.rows.length === 0;
    emptyState.hidden = state.rows.length > 0;
  }

  function renderTable() {
    syncOptionsUI();
    tableBody.innerHTML = "";

    state.rows.forEach((row, idx) => {
      const tr = document.createElement("tr");
      tr.dataset.id = row.id;

      // # column
      const tdIndex = document.createElement("td");
      tdIndex.className = "col-index";
      tdIndex.textContent = String(idx + 1);
      tr.appendChild(tdIndex);

      // Photo column
      const tdPhoto = document.createElement("td");
      tdPhoto.className = "col-photo";

      const photoBox = document.createElement("div");
      photoBox.className = "photo-box" + (row.photo ? " has-image" : "");
      photoBox.tabIndex = 0;
      photoBox.title = "Click to upload, drop image, or paste (Ctrl+V)";

      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.hidden = true;

      if (row.photo) {
        const img = document.createElement("img");
        img.src = row.photo;
        img.alt = row.name || `Item ${idx + 1}`;
        photoBox.appendChild(img);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "photo-remove-btn";
        removeBtn.title = "Remove photo";
        removeBtn.textContent = "×";
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          row.photo = null;
          saveState();
          renderTable();
        });
        photoBox.appendChild(removeBtn);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "photo-placeholder";
        placeholder.textContent = "Click or Drop Photo";
        photoBox.appendChild(placeholder);
      }

      photoBox.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", async () => {
        if (fileInput.files && fileInput.files[0]) {
          row.photo = await processImageFile(fileInput.files[0]);
          saveState();
          renderTable();
        }
      });

      photoBox.addEventListener("dragover", (e) => {
        e.preventDefault();
        photoBox.classList.add("drag-over");
      });
      photoBox.addEventListener("dragleave", () => {
        photoBox.classList.remove("drag-over");
      });
      photoBox.addEventListener("drop", async (e) => {
        e.preventDefault();
        photoBox.classList.remove("drag-over");
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith("image/")) {
          row.photo = await processImageFile(file);
          saveState();
          renderTable();
        }
      });

      photoBox.addEventListener("paste", async (e) => {
        const items = e.clipboardData?.items || [];
        for (const item of items) {
          if (item.type.startsWith("image/")) {
            e.preventDefault();
            const file = item.getAsFile();
            if (file) {
              row.photo = await processImageFile(file);
              saveState();
              renderTable();
            }
            break;
          }
        }
      });

      tdPhoto.appendChild(photoBox);
      tdPhoto.appendChild(fileInput);
      tr.appendChild(tdPhoto);

      // Name column
      const tdName = document.createElement("td");
      tdName.className = "col-name";
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "name-input";
      nameInput.placeholder = "Item name...";
      nameInput.value = row.name;
      nameInput.addEventListener("input", () => {
        row.name = nameInput.value;
        saveState();
      });
      tdName.appendChild(nameInput);
      tr.appendChild(tdName);

      // Remain badge (live-updated when Qty / In / Out change)
      const remainBadge = document.createElement("span");
      const updateRemainBadge = () => {
        const rem = calcRemain(row);
        remainBadge.textContent = String(rem);
        remainBadge.className = "remain-value" + (rem < 0 ? " negative" : "");
      };
      updateRemainBadge();

      const onStockChange = () => {
        updateRemainBadge();
        saveState();
        updateTotals();
      };

      // Quantity column
      const tdQty = document.createElement("td");
      tdQty.className = "col-qty";
      tdQty.appendChild(createNumberStepper(row, "qty", onStockChange));
      tr.appendChild(tdQty);

      // In column
      const tdIn = document.createElement("td");
      tdIn.className = "col-in col-stock";
      tdIn.appendChild(createNumberStepper(row, "inQty", onStockChange));
      tr.appendChild(tdIn);

      // Out column
      const tdOut = document.createElement("td");
      tdOut.className = "col-out col-stock";
      tdOut.appendChild(createNumberStepper(row, "outQty", onStockChange));
      tr.appendChild(tdOut);

      // Remain column
      const tdRemain = document.createElement("td");
      tdRemain.className = "col-remain col-stock";
      tdRemain.appendChild(remainBadge);
      tr.appendChild(tdRemain);

      // Remark column
      const tdRemark = document.createElement("td");
      tdRemark.className = "col-remark";
      const remarkInput = document.createElement("input");
      remarkInput.type = "text";
      remarkInput.className = "name-input";
      remarkInput.placeholder = "Remark...";
      remarkInput.value = row.remark || "";
      remarkInput.addEventListener("input", () => {
        row.remark = remarkInput.value;
        saveState();
      });
      tdRemark.appendChild(remarkInput);
      tr.appendChild(tdRemark);

      // Actions column
      const tdActions = document.createElement("td");
      tdActions.className = "col-actions no-print";
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";

      const btnUp = document.createElement("button");
      btnUp.type = "button";
      btnUp.className = "icon-btn";
      btnUp.title = "Move up";
      btnUp.textContent = "↑";
      btnUp.disabled = idx === 0;
      btnUp.addEventListener("click", () => {
        if (idx > 0) {
          [state.rows[idx - 1], state.rows[idx]] = [state.rows[idx], state.rows[idx - 1]];
          saveState();
          renderTable();
        }
      });

      const btnDown = document.createElement("button");
      btnDown.type = "button";
      btnDown.className = "icon-btn";
      btnDown.title = "Move down";
      btnDown.textContent = "↓";
      btnDown.disabled = idx === state.rows.length - 1;
      btnDown.addEventListener("click", () => {
        if (idx < state.rows.length - 1) {
          [state.rows[idx + 1], state.rows[idx]] = [state.rows[idx], state.rows[idx + 1]];
          saveState();
          renderTable();
        }
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "icon-btn delete";
      btnDel.title = "Delete row";
      btnDel.textContent = "✕";
      btnDel.addEventListener("click", () => {
        state.rows.splice(idx, 1);
        saveState();
        renderTable();
      });

      actionsWrap.append(btnUp, btnDown, btnDel);
      tdActions.appendChild(actionsWrap);
      tr.appendChild(tdActions);

      tableBody.appendChild(tr);
    });

    updateTotals();
  }

  // Event Listeners
  btnAddRow.addEventListener("click", () => {
    state.rows.push({ id: uid(), name: "", qty: 1, inQty: 0, outQty: 0, remark: "", photo: null });
    saveState();
    renderTable();
    const lastInput = tableBody.querySelector("tr:last-child .name-input");
    if (lastInput) lastInput.focus();
  });

  bulkPhotoInput.addEventListener("change", async () => {
    const files = Array.from(bulkPhotoInput.files || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (!files.length) return;
    for (const file of files) {
      const photo = await processImageFile(file);
      const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      state.rows.push({ id: uid(), name: baseName, qty: 1, inQty: 0, outQty: 0, remark: "", photo });
    }
    bulkPhotoInput.value = "";
    saveState();
    renderTable();
    showToast(`Added ${files.length} item(s)`);
  });

  btnClearAll.addEventListener("click", () => {
    if (state.rows.length === 0) return;
    if (confirm("Clear all items from the table?")) {
      state.rows = [];
      saveState();
      renderTable();
    }
  });

  langSelect.addEventListener("change", () => {
    state.lang = langSelect.value;
    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    state.headers = {
      index: preset.index,
      photo: preset.photo,
      name: preset.name,
      qty: preset.qty,
      inQty: preset.inQty,
      outQty: preset.outQty,
      remain: preset.remain,
      remark: preset.remark,
    };
    saveState();
    renderTable();
  });

  docTitleInput.addEventListener("input", () => {
    state.title = docTitleInput.value;
    sheetTitleDisplay.textContent = state.title.trim() || "Item List";
    saveState();
  });

  chkShowIndex.addEventListener("change", () => {
    state.showIndex = chkShowIndex.checked;
    saveState();
    syncOptionsUI();
  });

  chkShowBorders.addEventListener("change", () => {
    state.showBorders = chkShowBorders.checked;
    saveState();
    syncOptionsUI();
  });

  chkShowTotal.addEventListener("change", () => {
    state.showTotal = chkShowTotal.checked;
    saveState();
    syncOptionsUI();
  });

  chkShowStock.addEventListener("change", () => {
    state.showStock = chkShowStock.checked;
    saveState();
    syncOptionsUI();
  });

  chkShowRemark.addEventListener("change", () => {
    state.showRemark = chkShowRemark.checked;
    saveState();
    syncOptionsUI();
  });

  [
    [hdrIndex, "index"],
    [hdrPhoto, "photo"],
    [hdrName, "name"],
    [hdrQty, "qty"],
    [hdrIn, "inQty"],
    [hdrOut, "outQty"],
    [hdrRemain, "remain"],
    [hdrRemark, "remark"],
  ].forEach(([input, key]) => {
    input.addEventListener("input", () => {
      state.headers[key] = input.value;
      saveState();
    });
  });

  // =========================================================
  // High-DPI Canvas Renderer for Crisp JPG & PDF Export
  // =========================================================
  function loadImageElement(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapText(ctx, text, maxWidth) {
    const str = String(text || "");
    if (!str) return [""];
    const words = str.split(/\s+/);
    const lines = [];
    let current = "";

    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        // Handle single very long word
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
  }

  function getExportConfig() {
    const showStock = state.showStock !== false;
    const showRemark = state.showRemark !== false;
    const isWide = showStock || showRemark;
    const pageW = isWide ? 1123 : 794; // A4 landscape vs portrait at 96dpi
    const pageH = isWide ? 794 : 1123;
    const marginX = 40;
    const contentW = pageW - marginX * 2;
    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;

    const fixedIndex = state.showIndex ? 48 : 0;
    const fixedPhoto = 118;
    const fixedQty = showStock ? 88 : 120;
    const fixedIn = showStock ? 76 : 0;
    const fixedOut = showStock ? 76 : 0;
    const fixedRemain = showStock ? 86 : 0;
    const fixedRemark = showRemark ? (showStock ? 180 : 210) : 0;
    const nameW =
      contentW -
      fixedIndex -
      fixedPhoto -
      fixedQty -
      fixedIn -
      fixedOut -
      fixedRemain -
      fixedRemark;

    const cols = [];
    if (state.showIndex) {
      cols.push({ key: "index", width: fixedIndex, label: state.headers.index || preset.index, align: "center" });
    }
    cols.push({ key: "photo", width: fixedPhoto, label: state.headers.photo || preset.photo, align: "center" });
    cols.push({ key: "name", width: nameW, label: state.headers.name || preset.name, align: "left" });
    cols.push({ key: "qty", width: fixedQty, label: state.headers.qty || preset.qty, align: "center" });
    if (showStock) {
      cols.push({ key: "inQty", width: fixedIn, label: state.headers.inQty || preset.inQty, align: "center" });
      cols.push({ key: "outQty", width: fixedOut, label: state.headers.outQty || preset.outQty, align: "center" });
      cols.push({ key: "remain", width: fixedRemain, label: state.headers.remain || preset.remain, align: "center" });
    }
    if (showRemark) {
      cols.push({ key: "remark", width: fixedRemark, label: state.headers.remark || preset.remark, align: "left" });
    }

    return { isWide, pageW, pageH, marginX, contentW, cols, showStock, showRemark };
  }

  async function buildExportCanvases({ paginate }) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const loadedImages = await Promise.all(state.rows.map((r) => loadImageElement(r.photo)));

    const scale = 2; // 2x retina crispness
    const { pageW, pageH, marginX, contentW, cols, showStock, showRemark } = getExportConfig();
    const marginY = 40;
    const titleBlockH = 50;
    const headerRowH = 42;
    const totalRowH = 42;
    const minRowH = 82;
    const fontFamily = '"Inter", "Noto Sans Khmer", system-ui, sans-serif';

    const nameCol = cols.find((c) => c.key === "name");
    const remarkCol = cols.find((c) => c.key === "remark");

    // Measure each row height
    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");
    mCtx.font = `400 14px ${fontFamily}`;

    const rowLayouts = state.rows.map((row, i) => {
      const lines = wrapText(mCtx, row.name || "", (nameCol?.width || 200) - 20);
      const remarkLines = remarkCol
        ? wrapText(mCtx, row.remark || "", remarkCol.width - 18)
        : [""];
      const maxLines = Math.max(lines.length, remarkLines.length);
      const textH = maxLines * 20 + 20;
      const height = Math.max(minRowH, textH);
      return { row, img: loadedImages[i], lines, remarkLines, height, index: i + 1 };
    });

    // Split into pages
    const pages = [];
    if (!paginate) {
      const rowsH = rowLayouts.reduce((s, r) => s + r.height, 0);
      const totalH =
        marginY * 2 +
        titleBlockH +
        headerRowH +
        rowsH +
        (state.showTotal ? totalRowH : 0);
      pages.push({
        height: Math.max(420, totalH),
        rows: rowLayouts,
        showTitle: true,
        showTotal: state.showTotal,
      });
    } else {
      let currentRows = [];
      let usedH = marginY + titleBlockH + headerRowH;
      const maxY = pageH - marginY;

      rowLayouts.forEach((layout) => {
        if (usedH + layout.height > maxY && currentRows.length > 0) {
          pages.push({
            height: pageH,
            rows: currentRows,
            showTitle: pages.length === 0,
            showTotal: false,
          });
          currentRows = [layout];
          usedH = marginY + headerRowH + layout.height;
        } else {
          currentRows.push(layout);
          usedH += layout.height;
        }
      });

      if (state.showTotal && usedH + totalRowH > maxY && currentRows.length > 0) {
        pages.push({
          height: pageH,
          rows: currentRows,
          showTitle: pages.length === 0,
          showTotal: false,
        });
        pages.push({
          height: pageH,
          rows: [],
          showTitle: false,
          showTotal: true,
        });
      } else {
        pages.push({
          height: pageH,
          rows: currentRows,
          showTitle: pages.length === 0,
          showTotal: state.showTotal,
        });
      }
    }

    // Draw each page
    return pages.map((page, pageIdx) => {
      const canvas = document.createElement("canvas");
      canvas.width = pageW * scale;
      canvas.height = page.height * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);

      // Background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pageW, page.height);

      let y = marginY;

      // Title block
      if (page.showTitle) {
        ctx.fillStyle = "#0f172a";
        ctx.font = `700 22px ${fontFamily}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(state.title.trim() || "Item List", marginX, y + 16);

        ctx.fillStyle = "#64748b";
        ctx.font = `400 13px ${fontFamily}`;
        ctx.textAlign = "right";
        ctx.fillText(formatDate(), pageW - marginX, y + 16);
        y += titleBlockH;
      }

      // Helper to draw cell borders
      function drawRowCells(rowY, rowH, isHeader = false, isTotal = false) {
        if (isHeader) {
          ctx.fillStyle = "#f1f5f9";
          ctx.fillRect(marginX, rowY, contentW, rowH);
        } else if (isTotal) {
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(marginX, rowY, contentW, rowH);
        }

        if (state.showBorders) {
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1;
          ctx.strokeRect(marginX, rowY, contentW, rowH);

          let x = marginX;
          for (let i = 0; i < cols.length - 1; i++) {
            x += cols[i].width;
            ctx.beginPath();
            ctx.moveTo(x, rowY);
            ctx.lineTo(x, rowY + rowH);
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(marginX, rowY + rowH);
          ctx.lineTo(marginX + contentW, rowY + rowH);
          ctx.stroke();
        }
      }

      // Header row
      drawRowCells(y, headerRowH, true, false);
      ctx.fillStyle = "#0f172a";
      ctx.font = `700 14px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      let hx = marginX;
      cols.forEach((col) => {
        ctx.fillText(col.label, hx + col.width / 2, y + headerRowH / 2, col.width - 8);
        hx += col.width;
      });

      y += headerRowH;

      // Data rows
      page.rows.forEach((item) => {
        drawRowCells(y, item.height, false, false);
        let cx = marginX;

        cols.forEach((col) => {
          if (col.key === "index") {
            ctx.fillStyle = "#475569";
            ctx.font = `600 13px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(item.index), cx + col.width / 2, y + item.height / 2);
          } else if (col.key === "photo") {
            if (item.img) {
              const pad = 8;
              const maxW = col.width - pad * 2;
              const maxH = item.height - pad * 2;
              const ratio = Math.min(maxW / item.img.width, maxH / item.img.height);
              const dw = item.img.width * ratio;
              const dh = item.img.height * ratio;
              const dx = cx + (col.width - dw) / 2;
              const dy = y + (item.height - dh) / 2;
              ctx.drawImage(item.img, dx, dy, dw, dh);
            }
          } else if (col.key === "name") {
            ctx.fillStyle = "#0f172a";
            ctx.font = `400 14px ${fontFamily}`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            const lineH = 20;
            const startTextY = y + item.height / 2 - ((item.lines.length - 1) * lineH) / 2;
            item.lines.forEach((line, li) => {
              ctx.fillText(line, cx + 10, startTextY + li * lineH);
            });
          } else if (col.key === "qty" || col.key === "inQty" || col.key === "outQty") {
            ctx.fillStyle = "#0f172a";
            ctx.font = `600 15px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(Number(item.row[col.key]) || 0), cx + col.width / 2, y + item.height / 2);
          } else if (col.key === "remain") {
            const rem = calcRemain(item.row);
            ctx.fillStyle = rem < 0 ? "#dc2626" : "#0f172a";
            ctx.font = `700 15px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(rem), cx + col.width / 2, y + item.height / 2);
          } else if (col.key === "remark") {
            ctx.fillStyle = "#334155";
            ctx.font = `400 13px ${fontFamily}`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            const lineH = 19;
            const startTextY = y + item.height / 2 - ((item.remarkLines.length - 1) * lineH) / 2;
            item.remarkLines.forEach((line, li) => {
              ctx.fillText(line, cx + 9, startTextY + li * lineH);
            });
          }
          cx += col.width;
        });

        y += item.height;
      });

      // Total row
      if (page.showTotal) {
        drawRowCells(y, totalRowH, false, true);
        const totals = {
          qty: state.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
          inQty: state.rows.reduce((s, r) => s + (Number(r.inQty) || 0), 0),
          outQty: state.rows.reduce((s, r) => s + (Number(r.outQty) || 0), 0),
          remain: state.rows.reduce((s, r) => s + calcRemain(r), 0),
        };
        const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;

        let tx = marginX;
        cols.forEach((col) => {
          if (col.key === "name") {
            ctx.fillStyle = "#0f172a";
            ctx.font = `700 14px ${fontFamily}`;
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillText(preset.total, tx + col.width - 12, y + totalRowH / 2);
          } else if (col.key in totals) {
            ctx.fillStyle = "#0f172a";
            ctx.font = `700 15px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(totals[col.key]), tx + col.width / 2, y + totalRowH / 2);
          }
          tx += col.width;
        });
      }

      // Page number footer for multi-page PDF
      if (paginate && pages.length > 1) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = `400 11px ${fontFamily}`;
        ctx.textAlign = "center";
        ctx.fillText(`Page ${pageIdx + 1} of ${pages.length}`, pageW / 2, page.height - 20);
      }

      return canvas;
    });
  }

  function safeFilename(ext) {
    const base = (state.title || "item-list")
      .trim()
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_");
    return `${base || "item-list"}.${ext}`;
  }

  btnExportJpg.addEventListener("click", async () => {
    if (state.rows.length === 0) {
      showToast("Add at least one item before exporting.");
      return;
    }
    btnExportJpg.disabled = true;
    try {
      const [canvas] = await buildExportCanvases({ paginate: false });
      const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
      const link = document.createElement("a");
      link.download = safeFilename("jpg");
      link.href = dataUrl;
      link.click();
      showToast("JPG exported!");
    } catch (err) {
      console.error(err);
      showToast("Failed to export JPG.");
    } finally {
      btnExportJpg.disabled = false;
    }
  });

  btnExportPdf.addEventListener("click", async () => {
    if (state.rows.length === 0) {
      showToast("Add at least one item before exporting.");
      return;
    }
    btnExportPdf.disabled = true;
    try {
      const jsPDFCtor = window.jspdf?.jsPDF;
      if (!jsPDFCtor) {
        showToast("Opening print dialog for PDF...");
        window.print();
        return;
      }

      const { isWide } = getExportConfig();
      const canvases = await buildExportCanvases({ paginate: true });
      const pdf = new jsPDFCtor({
        orientation: isWide ? "landscape" : "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();

      canvases.forEach((canvas, idx) => {
        if (idx > 0) pdf.addPage();
        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        pdf.addImage(imgData, "JPEG", 0, 0, pdfW, pdfH);
      });

      pdf.save(safeFilename("pdf"));
      showToast("PDF exported!");
    } catch (err) {
      console.error(err);
      showToast("PDF export failed, opening print dialog...");
      window.print();
    } finally {
      btnExportPdf.disabled = false;
    }
  });

  function dataUrlToUint8Array(dataUrl) {
    const base64 = dataUrl.split(",")[1] || "";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function exportToWordDocFallback() {
    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    const { isWide, contentW, cols } = getExportConfig();
    const borderCss = state.showBorders ? "1px solid #cbd5e1" : "none";
    const rowBottomCss = state.showBorders ? "1px solid #cbd5e1" : "1px solid #e2e8f0";

    const totals = {
      qty: state.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
      inQty: state.rows.reduce((s, r) => s + (Number(r.inQty) || 0), 0),
      outQty: state.rows.reduce((s, r) => s + (Number(r.outQty) || 0), 0),
      remain: state.rows.reduce((s, r) => s + calcRemain(r), 0),
    };

    const colGroupHtml = cols
      .map((col) => `<col style="width:${((col.width / contentW) * 100).toFixed(2)}%;" />`)
      .join("");

    const headerHtml = cols
      .map(
        (col) =>
          `<th style="border:${borderCss};padding:8px 6px;text-align:center;vertical-align:middle;">${escapeHtml(col.label)}</th>`
      )
      .join("");

    const rowsHtml = state.rows
      .map((row, idx) => {
        const cellsHtml = cols
          .map((col) => {
            const style = `border:${borderCss};border-bottom:${rowBottomCss};padding:7px 8px;text-align:${col.align};vertical-align:middle;word-wrap:break-word;`;
            if (col.key === "index") return `<td style="${style}">${idx + 1}</td>`;
            if (col.key === "photo") {
              const img = row.photo
                ? `<img src="${row.photo}" width="80" style="max-width:80px;max-height:64px;" />`
                : "";
              return `<td style="${style}">${img}</td>`;
            }
            if (col.key === "name") return `<td style="${style}">${escapeHtml(row.name)}</td>`;
            if (col.key === "remark") return `<td style="${style}">${escapeHtml(row.remark || "")}</td>`;
            if (col.key === "remain") {
              return `<td style="${style}font-weight:bold;">${calcRemain(row)}</td>`;
            }
            return `<td style="${style}font-weight:bold;">${escapeHtml(Number(row[col.key]) || 0)}</td>`;
          })
          .join("");
        return `<tr>${cellsHtml}</tr>`;
      })
      .join("");

    const totalHtml = state.showTotal
      ? `<tr style="background:#f8fafc;font-weight:bold;">${cols
          .map((col) => {
            if (col.key === "name") {
              return `<td style="text-align:right;border:${borderCss};padding:8px;vertical-align:middle;">${escapeHtml(preset.total)}</td>`;
            }
            if (col.key in totals) {
              return `<td style="text-align:center;border:${borderCss};padding:8px;vertical-align:middle;">${totals[col.key]}</td>`;
            }
            return `<td style="border:${borderCss};padding:8px;vertical-align:middle;"></td>`;
          })
          .join("")}</tr>`
      : "";

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(state.title || "Item List")}</title>
  <style>
    @page { size: A4 ${isWide ? "landscape" : "portrait"}; margin: 12mm; }
    body { font-family: "Khmer OS Battambang", "Noto Sans Khmer", Calibri, Arial, sans-serif; font-size: 10.5pt; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  </style>
</head>
<body>
  <h2 style="margin:0 0 4px 0;">${escapeHtml(state.title.trim() || "Item List")}</h2>
  <p style="color:#64748b;font-size:10pt;margin:0 0 12px 0;">${escapeHtml(formatDate())}</p>
  <table>
    <colgroup>${colGroupHtml}</colgroup>
    <thead>
      <tr style="background:#f1f5f9;font-weight:bold;">${headerHtml}</tr>
    </thead>
    <tbody>
      ${rowsHtml}
      ${totalHtml}
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    downloadBlob(blob, safeFilename("doc"));
  }

  async function exportToDocx() {
    const docx = window.docx;
    if (!docx || !docx.Document || !docx.Packer) {
      exportToWordDocFallback();
      showToast("Word (.doc) exported!");
      return;
    }

    const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      Table,
      TableRow,
      TableCell,
      WidthType,
      AlignmentType,
      VerticalAlign,
      BorderStyle,
      ImageRun,
      ShadingType,
      PageOrientation,
      TableLayoutType,
      SimpleField,
    } = docx;

    const loadedImages = await Promise.all(state.rows.map((r) => loadImageElement(r.photo)));
    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    const { isWide, contentW, cols } = getExportConfig();

    // A4 printable width in DXA (twips) with 0.5 inch (720 dxa) left/right margins:
    // A4 Landscape = 16838 - 1440 = 15398 dxa; A4 Portrait = 11906 - 1440 = 10466 dxa
    const totalTableDxa = isWide ? 15398 : 10466;
    const colWidthsDxa = cols.map((col) => Math.round((col.width / contentW) * totalTableDxa));
    // Ensure exact sum matches totalTableDxa
    const dxaDiff = totalTableDxa - colWidthsDxa.reduce((s, w) => s + w, 0);
    const nameColIdx = cols.findIndex((c) => c.key === "name");
    if (nameColIdx >= 0) colWidthsDxa[nameColIdx] += dxaDiff;

    const totals = {
      qty: state.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
      inQty: state.rows.reduce((s, r) => s + (Number(r.inQty) || 0), 0),
      outQty: state.rows.reduce((s, r) => s + (Number(r.outQty) || 0), 0),
      remain: state.rows.reduce((s, r) => s + calcRemain(r), 0),
    };

    const cellBorder = state.showBorders
      ? { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" }
      : { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

    const bottomBorder = state.showBorders
      ? cellBorder
      : { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" };

    const cellBorders = {
      top: cellBorder,
      bottom: bottomBorder,
      left: cellBorder,
      right: cellBorder,
    };

    const wordFont = {
      name: "Khmer OS Battambang",
      ascii: "Calibri",
      hAnsi: "Calibri",
      cs: "Khmer OS Battambang",
    };

    const makeTextCell = (text, widthDxa, opts = {}) =>
      new TableCell({
        width: { size: widthDxa, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        borders: cellBorders,
        shading: opts.fill
          ? { type: ShadingType.CLEAR, color: "auto", fill: opts.fill }
          : undefined,
        margins: { top: 90, bottom: 90, left: 100, right: 100 },
        children: [
          new Paragraph({
            alignment: opts.align || AlignmentType.LEFT,
            spacing: { before: 0, after: 0, line: 260 },
            children: [
              new TextRun({
                text: String(text ?? ""),
                bold: Boolean(opts.bold),
                size: opts.size || 20,
                color: opts.color || "0F172A",
                font: wordFont,
              }),
            ],
          }),
        ],
      });

    // Header row
    const headerCells = cols.map((col, i) =>
      makeTextCell(col.label, colWidthsDxa[i], {
        align: AlignmentType.CENTER,
        bold: true,
        size: isWide ? 19 : 21,
        fill: "F1F5F9",
      })
    );

    const tableRows = [
      new TableRow({ tableHeader: true, cantSplit: true, children: headerCells }),
    ];

    // Data rows
    state.rows.forEach((row, idx) => {
      const cells = cols.map((col, i) => {
        const widthDxa = colWidthsDxa[i];
        if (col.key === "index") {
          return makeTextCell(idx + 1, widthDxa, {
            align: AlignmentType.CENTER,
            bold: true,
            color: "475569",
          });
        }
        if (col.key === "photo") {
          const imgEl = loadedImages[idx];
          let photoParagraph;
          if (row.photo && imgEl) {
            const maxW = 78;
            const maxH = 60;
            const ratio = Math.min(maxW / (imgEl.width || maxW), maxH / (imgEl.height || maxH));
            const w = Math.max(16, Math.round((imgEl.width || maxW) * ratio));
            const h = Math.max(16, Math.round((imgEl.height || maxH) * ratio));
            photoParagraph = new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 0 },
              children: [
                new ImageRun({
                  data: dataUrlToUint8Array(row.photo),
                  transformation: { width: w, height: h },
                  type: "jpg",
                }),
              ],
            });
          } else {
            photoParagraph = new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 0 },
              children: [new TextRun({ text: "", font: wordFont })],
            });
          }
          return new TableCell({
            width: { size: widthDxa, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: cellBorders,
            margins: { top: 80, bottom: 80, left: 80, right: 80 },
            children: [photoParagraph],
          });
        }
        if (col.key === "name") {
          return makeTextCell(row.name || "", widthDxa, { align: AlignmentType.LEFT });
        }
        if (col.key === "remark") {
          return makeTextCell(row.remark || "", widthDxa, { align: AlignmentType.LEFT });
        }
        if (col.key === "remain") {
          const rem = calcRemain(row);
          return makeTextCell(rem, widthDxa, {
            align: AlignmentType.CENTER,
            bold: true,
            color: rem < 0 ? "DC2626" : "0F172A",
          });
        }
        return makeTextCell(Number(row[col.key]) || 0, widthDxa, {
          align: AlignmentType.CENTER,
          bold: true,
        });
      });

      tableRows.push(new TableRow({ cantSplit: true, children: cells }));
    });

    // Total row
    if (state.showTotal) {
      const totalCells = cols.map((col, i) => {
        const widthDxa = colWidthsDxa[i];
        if (col.key === "name") {
          return makeTextCell(preset.total, widthDxa, {
            align: AlignmentType.RIGHT,
            bold: true,
            fill: "F8FAFC",
          });
        }
        if (col.key in totals) {
          if (SimpleField) {
            return new TableCell({
              width: { size: widthDxa, type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              borders: cellBorders,
              shading: { type: ShadingType.CLEAR, color: "auto", fill: "F8FAFC" },
              margins: { top: 90, bottom: 90, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0, line: 260 },
                  children: [
                    new SimpleField("=SUM(ABOVE)", String(totals[col.key])),
                  ],
                }),
              ],
            });
          }
          return makeTextCell(totals[col.key], widthDxa, {
            align: AlignmentType.CENTER,
            bold: true,
            fill: "F8FAFC",
          });
        }
        return makeTextCell("", widthDxa, { fill: "F8FAFC" });
      });
      tableRows.push(new TableRow({ cantSplit: true, children: totalCells }));
    }

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: { top: 720, bottom: 720, left: 720, right: 720 },
              size: isWide ? { orientation: PageOrientation.LANDSCAPE } : undefined,
            },
          },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 60 },
              children: [
                new TextRun({
                  text: state.title.trim() || "Item List",
                  bold: true,
                  size: 32,
                  color: "0F172A",
                  font: wordFont,
                }),
              ],
            }),
            new Paragraph({
              spacing: { before: 0, after: 180 },
              children: [
                new TextRun({
                  text: formatDate(),
                  size: 20,
                  color: "64748B",
                  font: wordFont,
                }),
              ],
            }),
            new Table({
              width: { size: totalTableDxa, type: WidthType.DXA },
              layout: TableLayoutType.FIXED,
              columnWidths: colWidthsDxa,
              rows: tableRows,
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, safeFilename("docx"));
    showToast("Word (.docx) exported!");
  }

  btnExportWord.addEventListener("click", async () => {
    if (state.rows.length === 0) {
      showToast("Add at least one item before exporting.");
      return;
    }
    btnExportWord.disabled = true;
    try {
      await exportToDocx();
    } catch (err) {
      console.error(err);
      exportToWordDocFallback();
      showToast("Word (.doc) exported!");
    } finally {
      btnExportWord.disabled = false;
    }
  });

  function colIndexToLetter(colIdx1Based) {
    let n = colIdx1Based;
    let letter = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      letter = String.fromCharCode(65 + rem) + letter;
      n = Math.floor((n - 1) / 26);
    }
    return letter;
  }

  function exportToCsvFallback() {
    const { cols } = getExportConfig();
    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [cols.map((c) => csvEscape(c.label)).join(",")];
    state.rows.forEach((row, idx) => {
      const cells = cols.map((col) => {
        if (col.key === "index") return csvEscape(idx + 1);
        if (col.key === "photo") return csvEscape(row.photo ? "[Photo]" : "");
        if (col.key === "name") return csvEscape(row.name || "");
        if (col.key === "remark") return csvEscape(row.remark || "");
        if (col.key === "remain") return csvEscape(calcRemain(row));
        return csvEscape(Number(row[col.key]) || 0);
      });
      lines.push(cells.join(","));
    });
    const blob = new Blob(["\ufeff", lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    downloadBlob(blob, safeFilename("csv"));
  }

  async function exportToExcel() {
    const ExcelJS = window.ExcelJS;
    if (!ExcelJS || !ExcelJS.Workbook) {
      exportToCsvFallback();
      showToast("Excel (.csv) exported!");
      return;
    }

    const { isWide, cols } = getExportConfig();
    const preset = HEADER_PRESETS[state.lang] || HEADER_PRESETS.bilingual;
    const loadedImages = await Promise.all(state.rows.map((r) => loadImageElement(r.photo)));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "List Table Maker";
    workbook.created = new Date();
    workbook.calcProperties.fullCalcOnLoad = true;

    const sheet = workbook.addWorksheet("Item List", {
      views: [{ state: "frozen", ySplit: 3 }],
      pageSetup: {
        paperSize: 9, // A4
        orientation: isWide ? "landscape" : "portrait",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    const excelFontName = "Khmer OS Battambang";
    const lastColLetter = colIndexToLetter(cols.length);

    // Title & Date rows merged cleanly across all table columns
    const titleRow = sheet.addRow([state.title.trim() || "Item List"]);
    sheet.mergeCells(`A1:${lastColLetter}1`);
    titleRow.font = { name: excelFontName, size: 15, bold: true, color: { argb: "FF0F172A" } };
    titleRow.alignment = { vertical: "middle", horizontal: "left" };
    titleRow.height = 30;

    const dateRow = sheet.addRow([formatDate()]);
    sheet.mergeCells(`A2:${lastColLetter}2`);
    dateRow.font = { name: excelFontName, size: 10, color: { argb: "FF64748B" } };
    dateRow.alignment = { vertical: "middle", horizontal: "left" };
    dateRow.height = 20;

    // Generous column widths so Khmer + English headers & text fit neatly
    const excelWidthMap = {
      index: 8,
      photo: 18,
      name: 34,
      qty: 16,
      inQty: 14,
      outQty: 14,
      remain: 17,
      remark: 28,
    };
    sheet.columns = cols.map((col) => ({
      key: col.key,
      width: excelWidthMap[col.key] || 16,
    }));

    const borderStyle = state.showBorders
      ? {
          top: { style: "thin", color: { argb: "FFCBD5E1" } },
          left: { style: "thin", color: { argb: "FFCBD5E1" } },
          bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
          right: { style: "thin", color: { argb: "FFCBD5E1" } },
        }
      : {
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        };

    // Header row (row 3)
    const headerRow = sheet.addRow(cols.map((c) => c.label));
    headerRow.height = 34;
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { name: excelFontName, size: 11, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = borderStyle;
    });

    const colPos = {};
    cols.forEach((c, i) => {
      colPos[c.key] = i + 1;
    });

    const firstDataRowNum = 4;

    // Data rows
    state.rows.forEach((row, idx) => {
      const excelRowNum = firstDataRowNum + idx;
      const values = cols.map((col) => {
        if (col.key === "index") return idx + 1;
        if (col.key === "photo") return "";
        if (col.key === "name") return row.name || "";
        if (col.key === "remark") return row.remark || "";
        if (col.key === "remain") {
          const qL = colIndexToLetter(colPos.qty);
          const iL = colIndexToLetter(colPos.inQty);
          const oL = colIndexToLetter(colPos.outQty);
          return {
            formula: `${qL}${excelRowNum}+${iL}${excelRowNum}-${oL}${excelRowNum}`,
            result: calcRemain(row),
          };
        }
        return Number(row[col.key]) || 0;
      });

      const dataRow = sheet.addRow(values);
      dataRow.height = row.photo ? 66 : 28;

      dataRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const col = cols[colNumber - 1];
        cell.font = {
          name: excelFontName,
          size: 11,
          bold: col.key === "qty" || col.key === "remain",
          color: {
            argb: col.key === "remain" && calcRemain(row) < 0 ? "FFDC2626" : "FF0F172A",
          },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: col.align || "center",
          wrapText: col.key === "name" || col.key === "remark",
        };
        cell.border = borderStyle;
      });

      // Embed photo centered in Photo column
      const imgEl = loadedImages[idx];
      if (row.photo && imgEl && colPos.photo) {
        const imageId = workbook.addImage({
          base64: row.photo,
          extension: "jpeg",
        });
        const maxW = 86;
        const maxH = 72;
        const ratio = Math.min(maxW / (imgEl.width || maxW), maxH / (imgEl.height || maxH));
        const w = Math.max(16, Math.round((imgEl.width || maxW) * ratio));
        const h = Math.max(16, Math.round((imgEl.height || maxH) * ratio));

        sheet.addImage(imageId, {
          tl: { col: colPos.photo - 1 + 0.14, row: excelRowNum - 1 + 0.08 },
          ext: { width: w, height: h },
          editAs: "oneCell",
        });
      }
    });

    // Total row with dynamic SUM formulas (auto-includes newly inserted rows above Total)
    if (state.showTotal && state.rows.length > 0) {
      const sumKeys = new Set(["qty", "inQty", "outQty", "remain"]);
      const totalValues = cols.map((col, i) => {
        if (col.key === "name") return preset.total;
        if (sumKeys.has(col.key)) {
          const letter = colIndexToLetter(i + 1);
          const fallbackSum =
            col.key === "remain"
              ? state.rows.reduce((s, r) => s + calcRemain(r), 0)
              : state.rows.reduce((s, r) => s + (Number(r[col.key]) || 0), 0);
          return {
            formula: `SUM(${letter}${firstDataRowNum}:INDIRECT("${letter}"&ROW()-1))`,
            result: fallbackSum,
          };
        }
        return "";
      });

      const totalRow = sheet.addRow(totalValues);
      totalRow.height = 28;
      totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const col = cols[colNumber - 1];
        cell.font = { name: excelFontName, size: 11, bold: true, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        cell.alignment = {
          vertical: "middle",
          horizontal: col.key === "name" ? "right" : "center",
        };
        cell.border = borderStyle;
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    downloadBlob(blob, safeFilename("xlsx"));
    showToast("Excel (.xlsx) exported!");
  }

  btnExportExcel.addEventListener("click", async () => {
    if (state.rows.length === 0) {
      showToast("Add at least one item before exporting.");
      return;
    }
    btnExportExcel.disabled = true;
    try {
      await exportToExcel();
    } catch (err) {
      console.error(err);
      exportToCsvFallback();
      showToast("Excel (.csv) exported!");
    } finally {
      btnExportExcel.disabled = false;
    }
  });

  // =========================================================
  // Saved Lists & JSON Backup/Restore
  // =========================================================
  async function refreshSavedCount() {
    try {
      const list = await idbGetAllSaved();
      savedCountEl.textContent = String(list.length);
    } catch {
      savedCountEl.textContent = "0";
    }
  }

  async function renderSavedListsModal() {
    savedListsBody.innerHTML = "<p style='color:#64748b;margin:0;'>Loading...</p>";
    try {
      const entries = await idbGetAllSaved();
      savedCountEl.textContent = String(entries.length);

      if (entries.length === 0) {
        savedListsBody.innerHTML =
          "<p style='color:#64748b;margin:8px 0;text-align:center;'>No saved lists yet. Click <strong>Save List</strong> to store your current item list.</p>";
        return;
      }

      savedListsBody.innerHTML = "";
      entries.forEach((entry) => {
        const itemCount = entry.data?.rows?.length || 0;
        const totalQty = (entry.data?.rows || []).reduce(
          (s, r) => s + (Number(r.qty) || 0),
          0
        );
        const dateStr = entry.updatedAt
          ? new Date(entry.updatedAt).toLocaleString()
          : "";

        const card = document.createElement("div");
        card.className = "saved-list-item";

        const info = document.createElement("div");
        info.className = "saved-list-info";

        const titleEl = document.createElement("div");
        titleEl.className = "saved-list-title";
        titleEl.textContent = entry.title || "Item List";

        const metaEl = document.createElement("div");
        metaEl.className = "saved-list-meta";
        metaEl.textContent = `${itemCount} items · Total qty: ${totalQty}${dateStr ? ` · ${dateStr}` : ""}`;

        info.append(titleEl, metaEl);

        const actions = document.createElement("div");
        actions.className = "saved-list-actions";

        const btnLoad = document.createElement("button");
        btnLoad.type = "button";
        btnLoad.className = "btn btn-primary btn-sm";
        btnLoad.textContent = "Load";
        btnLoad.addEventListener("click", () => {
          state = {
            ...defaultState(),
            ...entry.data,
            savedId: entry.id,
          };
          saveState();
          renderTable();
          savedListsModal.hidden = true;
          showToast(`Loaded "${entry.title || "Item List"}"`);
        });

        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "btn btn-ghost-danger btn-sm";
        btnDel.textContent = "Delete";
        btnDel.addEventListener("click", async () => {
          await idbDeleteSaved(entry.id);
          if (state.savedId === entry.id) {
            state.savedId = null;
            saveState();
          }
          await renderSavedListsModal();
          showToast("Saved list deleted.");
        });

        actions.append(btnLoad, btnDel);
        card.append(info, actions);
        savedListsBody.appendChild(card);
      });
    } catch (err) {
      console.error(err);
      savedListsBody.innerHTML =
        "<p style='color:#dc2626;margin:0;'>Could not read saved lists from browser storage.</p>";
    }
  }

  btnSaveList.addEventListener("click", async () => {
    const title = (state.title || "Item List").trim() || "Item List";
    const id = state.savedId || uid();
    state.savedId = id;
    const entry = {
      id,
      title,
      updatedAt: Date.now(),
      data: JSON.parse(JSON.stringify(state)),
    };
    try {
      await idbPutSaved(entry);
      saveState();
      await refreshSavedCount();
      showToast(`Saved "${title}"!`);
    } catch (err) {
      console.error(err);
      showToast("Failed to save list.");
    }
  });

  btnOpenSavedLists.addEventListener("click", () => {
    savedListsModal.hidden = false;
    renderSavedListsModal();
  });

  [btnCloseModal, btnCloseModalFooter].forEach((btn) => {
    btn.addEventListener("click", () => {
      savedListsModal.hidden = true;
    });
  });

  savedListsModal.addEventListener("click", (e) => {
    if (e.target === savedListsModal) {
      savedListsModal.hidden = true;
    }
  });

  btnNewBlankList.addEventListener("click", () => {
    state = {
      ...defaultState(),
      savedId: null,
      title: "New Item List",
      rows: [{ id: uid(), name: "", qty: 1, photo: null }],
    };
    saveState();
    renderTable();
    savedListsModal.hidden = true;
    showToast("Started a new blank list.");
  });

  btnBackupJson.addEventListener("click", () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      list: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    downloadBlob(blob, safeFilename("json"));
    showToast("Backup (.json) downloaded!");
  });

  restoreJsonInput.addEventListener("change", async () => {
    const file = restoreJsonInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const listData = parsed?.list || parsed;
      if (!listData || !Array.isArray(listData.rows)) {
        throw new Error("Invalid backup format");
      }
      state = {
        ...defaultState(),
        ...listData,
      };
      saveState();
      renderTable();
      showToast("Item list restored from backup!");
    } catch (err) {
      console.error(err);
      showToast("Invalid backup .json file.");
    } finally {
      restoreJsonInput.value = "";
    }
  });

  // Initial render & hydrate from IndexedDB (supports large photo lists)
  renderTable();
  (async () => {
    try {
      const stored = await idbGetCurrent();
      if (stored && Array.isArray(stored.rows)) {
        state = { ...defaultState(), ...stored };
        renderTable();
      } else {
        await idbSetCurrent(state);
      }
    } catch {
      // Fallback already rendered from localStorage
    }
    refreshSavedCount();
  })();
})();
