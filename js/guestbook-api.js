"use strict";

const guestbookApi = (() => {
  let config;

  async function getConfig() {
    if (config) return config;

    try {
      const response = await fetch("js/guestbook-config.local.json", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const settings = await response.json();
      const endpoint = new URL(settings.endpoint);
      if (
        endpoint.protocol !== "https:" ||
        typeof settings.apiKey !== "string" ||
        !settings.apiKey.trim()
      ) {
        throw new Error();
      }
      config = { endpoint: endpoint.href, apiKey: settings.apiKey.trim() };
      return config;
    } catch {
      throw new Error("방명록 연결 설정을 확인해 주세요.");
    }
  }

  async function request(query, variables) {
    const { endpoint, apiKey } = await getConfig();
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error(`방명록 API 요청 실패 (HTTP ${response.status})`);

    const result = await response.json();
    if (result.errors?.length || !result.data) {
      throw new Error("방명록 API가 요청을 처리하지 못했습니다.");
    }
    return result.data;
  }

  return {
    async createEntry(input) {
      const data = await request(
        `mutation CreateGuestbookEntry($input: CreateGuestbookEntryInput!) {
          createGuestbookEntry(input: $input) { id name message createdAt }
        }`,
        { input },
      );
      return data.createGuestbookEntry;
    },
    async listEntries(nextToken) {
      const data = await request(
        `query ListGuestbookEntries($nextToken: String) {
          listGuestbookEntries(nextToken: $nextToken) {
            items { id name message createdAt }
            nextToken
          }
        }`,
        { nextToken },
      );
      return data.listGuestbookEntries;
    },
  };
})();
