"use strict";

const navigationLinks = document.querySelectorAll("nav a");

function updateCurrentLink() {
  const currentHash = window.location.hash || "#home";

  for (const link of navigationLinks) {
    if (link.hash === currentHash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

window.addEventListener("hashchange", updateCurrentLink);
updateCurrentLink();

const guestForm = document.querySelector("#guest-form");
const guestName = document.querySelector("#guest-name");
const guestMessage = document.querySelector("#guest-message");
const submitGuest = guestForm.querySelector("button");
const submitStatus = document.querySelector("#guest-submit-status");
const listStatus = document.querySelector("#guest-list-status");
const guestList = document.querySelector("#guest-list");
const moreGuests = document.querySelector("#guest-more");
const retryGuests = document.querySelector("#guest-retry");
const guestTimeFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

let pageRequest = 0;
let nextGuestToken = null;
let loadingGuests = false;
let submittingGuest = false;
const displayedGuestIds = new Set();

function showGuestStatus(element, message, isError = false) {
  element.textContent = message;
  element.toggleAttribute("data-error", isError);
}

function updateGuestButtons() {
  submitGuest.disabled = submittingGuest;
  moreGuests.disabled = loadingGuests || submittingGuest;
  retryGuests.disabled = loadingGuests || submittingGuest;
}

function renderGuestEntry(entry) {
  const item = document.createElement("li");
  const header = document.createElement("div");
  const name = document.createElement("strong");
  const time = document.createElement("time");
  const message = document.createElement("p");
  name.textContent = entry.name;
  time.dateTime = entry.createdAt;
  time.textContent = guestTimeFormat.format(new Date(entry.createdAt));
  message.textContent = entry.message;
  header.append(name, time);
  item.append(header, message);
  return item;
}

async function loadGuestEntries({ append = false } = {}) {
  const requestId = ++pageRequest;
  loadingGuests = true;
  retryGuests.hidden = true;
  updateGuestButtons();
  showGuestStatus(listStatus, "방명록을 불러오는 중입니다.");

  try {
    const page = await guestbookApi.listEntries(append ? nextGuestToken : null);
    if (requestId !== pageRequest) return;

    if (!append) {
      guestList.replaceChildren();
      displayedGuestIds.clear();
    }
    for (const entry of page.items) {
      if (displayedGuestIds.has(entry.id)) continue;
      guestList.append(renderGuestEntry(entry));
      displayedGuestIds.add(entry.id);
    }
    nextGuestToken = page.nextToken ?? null;
    moreGuests.hidden = !nextGuestToken;
    showGuestStatus(listStatus, displayedGuestIds.size ? "" : "아직 남겨진 방명록이 없습니다.");
  } catch (error) {
    if (requestId !== pageRequest) return;
    retryGuests.hidden = append;
    const message = error.message === "방명록 연결 설정을 확인해 주세요."
      ? error.message
      : "방명록을 불러오지 못했습니다. 다시 시도해 주세요.";
    showGuestStatus(listStatus, message, true);
  } finally {
    if (requestId === pageRequest) {
      loadingGuests = false;
      updateGuestButtons();
    }
  }
}

guestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submittingGuest) return;

  const name = guestName.value.trim();
  const message = guestMessage.value.trim();
  const invalidField = !name || name.length > guestName.maxLength ? guestName
    : !message || message.length > guestMessage.maxLength ? guestMessage : null;
  if (invalidField) {
    showGuestStatus(submitStatus, "이름은 1~20자, 메시지는 1~300자로 입력해 주세요.", true);
    invalidField.focus();
    return;
  }

  submittingGuest = true;
  guestName.readOnly = true;
  guestMessage.readOnly = true;
  updateGuestButtons();
  showGuestStatus(submitStatus, "방명록을 등록하는 중입니다.");
  try {
    await guestbookApi.createEntry({ name, message });
    guestForm.reset();
    showGuestStatus(submitStatus, "방명록을 등록했습니다.");
    void loadGuestEntries();
  } catch (error) {
    const message = error.message === "방명록 연결 설정을 확인해 주세요."
      ? error.message
      : "방명록을 등록하지 못했습니다. 다시 시도해 주세요.";
    showGuestStatus(submitStatus, message, true);
  } finally {
    submittingGuest = false;
    guestName.readOnly = false;
    guestMessage.readOnly = false;
    updateGuestButtons();
  }
});

retryGuests.addEventListener("click", () => {
  if (!loadingGuests && !submittingGuest) void loadGuestEntries();
});
moreGuests.addEventListener("click", () => {
  if (!loadingGuests && !submittingGuest && nextGuestToken) {
    void loadGuestEntries({ append: true });
  }
});

void loadGuestEntries();
