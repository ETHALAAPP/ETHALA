import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  bubblePosition,
  EMPTY_CONTEXT,
  groupMessages,
  matchRanges,
  newConversation,
  newConversationMessage,
  restoreConversations,
  searchMessages,
  sharedMedia,
  splitPinned,
  type Conversation,
  type ConversationMessage,
} from "@/data/conversations";
import { associatedCare, sharedCare } from "@/data/messenger";
import type { CarePost, Proposal } from "@/data/publications";
import type { CareRequest } from "@/data/types";
import { INITIAL_STATE, reducer, type DemoState } from "@/state/demo/reducer";

/* Messenger 2.0 — the list, the thread, the care a conversation is about,
   and what storage may bring back. */

const at = (h: number, m = 0, day = 20) => new Date(2026, 10, day, h, m).toISOString();
const msg = (author: "owner" | "sitter", text: string, createdAt: string, id = `${author}-${createdAt}`): ConversationMessage => ({ id, author, text, createdAt });
const conv = (patch: Partial<Conversation> = {}): Conversation => ({
  ...newConversation({ sitterId: "s1", ownerName: "Lina K.", context: EMPTY_CONTEXT, now: at(9) }),
  ...patch,
});

describe("the thread", () => {
  test("runs of one author group, break after a silence, and days split", () => {
    const days = groupMessages([
      msg("owner", "a", at(10, 0)),
      msg("owner", "b", at(10, 2)),
      msg("sitter", "c", at(10, 3)),
      msg("sitter", "d", at(11, 0)),
      msg("sitter", "e", at(9, 0, 21)),
    ]);
    assert.equal(days.length, 2);
    assert.deepEqual(days[0].groups.map((g) => g.messages.map((m) => m.text).join("")), ["ab", "c", "d"]);
    assert.equal(days[1].groups.length, 1);
  });

  test("corners follow the position in the run", () => {
    assert.equal(bubblePosition(0, 1), "single");
    assert.deepEqual([0, 1, 2].map((i) => bubblePosition(i, 3)), ["first", "middle", "last"]);
  });

  test("search finds every message, accents folded, and marks where", () => {
    const list = [msg("owner", "Éloïse viendra", at(10)), msg("sitter", "Parfait", at(11)), msg("owner", "eloise encore", at(12))];
    assert.deepEqual(searchMessages(list, "eloise").map((m) => m.text), ["Éloïse viendra", "eloise encore"]);
    assert.deepEqual(matchRanges("Éloïse viendra", "eloise"), [[0, 6]]);
    assert.deepEqual(searchMessages(list, "  "), []);
  });

  test("shared media is gathered newest first, photos apart from files", () => {
    const m1 = { ...msg("owner", "", at(10)), attachments: [{ id: "a", kind: "photo" as const, name: "a.webp", mime: "image/webp", size: 1 }] };
    const m2 = { ...msg("sitter", "", at(11)), attachments: [{ id: "b", kind: "file" as const, name: "b.pdf", mime: "application/pdf", size: 1 }, { id: "c", kind: "photo" as const, name: "c.webp", mime: "image/webp", size: 1 }] };
    const media = sharedMedia([m1, m2]);
    assert.deepEqual(media.photos.map((p) => p.attachment.id), ["c", "a"]);
    assert.deepEqual(media.files.map((p) => p.attachment.id), ["b"]);
  });
});

describe("the list", () => {
  test("pinned ones on top, most recently pinned first, never twice", () => {
    const a = conv({ id: "a" });
    const b = conv({ id: "b", pinned: { owner: at(10), sitter: null } });
    const c = conv({ id: "c", pinned: { owner: at(12), sitter: null } });
    const { pinned, recent } = splitPinned([a, b, c], "owner");
    assert.deepEqual(pinned.map((x) => x.id), ["c", "b"]);
    assert.deepEqual(recent.map((x) => x.id), ["a"]);
    /* A pin is the owner space's preference only. */
    assert.equal(splitPinned([a, b, c], "sitter").pinned.length, 0);
  });
});

describe("messages and storage", () => {
  test("a message may be a photo alone; an empty one is refused", () => {
    const base = { ...INITIAL_STATE, conversations: [conv({ id: "k" })] } as DemoState;
    const photo = newConversationMessage("owner", "", undefined, { attachments: [{ id: "p", kind: "photo", name: "p.webp", mime: "image/webp", size: 10 }] });
    assert.equal(reducer(base, { type: "addConversationMessage", id: "k", message: photo }).conversations[0].messages.length, 1);
    const empty = newConversationMessage("owner", "   ");
    assert.equal(reducer(base, { type: "addConversationMessage", id: "k", message: empty }).conversations[0].messages.length, 0);
  });

  test("pinning a message names one that exists, once", () => {
    const m = msg("sitter", "clé chez la voisine", at(10), "m1");
    let s = { ...INITIAL_STATE, conversations: [conv({ id: "k", messages: [m] })] } as DemoState;
    s = reducer(s, { type: "pinMessage", id: "k", side: "owner", messageId: "m1", pinned: true });
    s = reducer(s, { type: "pinMessage", id: "k", side: "owner", messageId: "m1", pinned: true });
    s = reducer(s, { type: "pinMessage", id: "k", side: "owner", messageId: "ghost", pinned: true });
    assert.deepEqual(s.conversations[0].pins.owner, ["m1"]);
    s = reducer(s, { type: "pinMessage", id: "k", side: "owner", messageId: "m1", pinned: false });
    assert.deepEqual(s.conversations[0].pins.owner, []);
  });

  test("storage never brings back a video, a foreign thumbnail or an empty message", () => {
    const [c] = restoreConversations([
      {
        id: "k",
        sitterId: "s1",
        ownerName: "Lina K.",
        createdAt: at(9),
        context: {},
        seen: {},
        messages: [
          { id: "1", author: "owner", text: "", createdAt: at(10), attachments: [{ id: "v", kind: "file", name: "v.mp4", mime: "video/mp4", size: 5 }] },
          { id: "2", author: "owner", text: "", createdAt: at(11), attachments: [{ id: "p", kind: "photo", name: "p", mime: "image/webp", size: 5, thumb: "https://evil.example/x.png" }] },
          { id: "3", author: "sitter", text: "ok", createdAt: at(12), share: { kind: "request", id: "r1" } },
        ],
        care: { kind: "nope", id: "x" },
      },
    ]);
    assert.deepEqual(c.messages.map((m) => m.id), ["2", "3"]);
    assert.equal(c.messages[0].attachments?.[0].thumb, undefined);
    assert.deepEqual(c.messages[1].share, { kind: "request", id: "r1" });
    assert.equal(c.care, null);
    assert.deepEqual(c.pinned, { owner: null, sitter: null });
    assert.deepEqual(c.pins, { owner: [], sitter: [] });
  });
});

describe("the care a conversation is about", () => {
  const pet = { id: "p", name: "Rex", species: "dog" } as unknown as CareRequest["pet"];
  const request = (over: Partial<CareRequest>): CareRequest =>
    ({ id: "r", createdAt: at(8), sitterId: "s1", pet, careType: "boarding", dates: { start: "2026-12-01", end: "2026-12-03" }, communeCode: null, ownerName: "Lina K.", displayedRate: null, status: "pending", respondedAt: null, ...over }) as CareRequest;
  const post = { id: "post1", pet, petId: null, careType: "visit", dates: { start: "2026-12-10", end: "2026-12-11" }, wilayaCode: "16", communeCode: null, ownerName: "Lina K.", status: "open", acceptedProposalId: null, isDemoFixture: false, createdAt: at(7) } as unknown as CarePost;
  const proposal = (over: Partial<Proposal>): Proposal => ({ id: "pr", postId: "post1", sitterId: "s1", createdAt: at(9), message: "", status: "pending", ...over }) as Proposal;

  test("only what the two really share: their direct requests and the posts the sitter proposed on", () => {
    const state = {
      ...INITIAL_STATE,
      requests: [request({ id: "mine" }), request({ id: "other-sitter", sitterId: "s2" }), request({ id: "other-owner", ownerName: "Amel B." })],
      posts: [post],
      proposals: [proposal({}), proposal({ id: "pr2", sitterId: "s2" })],
    } as DemoState;
    const items = sharedCare(state, { sitterId: "s1", ownerName: "Lina K." });
    assert.deepEqual(items.map((i) => `${i.ref.kind}:${i.ref.id}`).sort(), ["post:post1", "request:mine"]);
  });

  test("nothing is associated by itself, and a reference no longer shared reads as none", () => {
    const state = { ...INITIAL_STATE, requests: [request({ id: "mine" })] } as DemoState;
    const c = conv({ id: "k" });
    assert.equal(associatedCare(state, c), null);
    assert.equal(associatedCare(state, { ...c, care: { kind: "request", id: "mine" } })?.ref.id, "mine");
    assert.equal(associatedCare(state, { ...c, care: { kind: "request", id: "gone" } }), null);
  });

  test("changing the association rewrites no message", () => {
    const m = msg("owner", "bonjour", at(10), "m1");
    let s = { ...INITIAL_STATE, conversations: [conv({ id: "k", messages: [m] })] } as DemoState;
    s = reducer(s, { type: "setConversationCare", id: "k", care: { kind: "request", id: "mine" } });
    assert.deepEqual(s.conversations[0].care, { kind: "request", id: "mine" });
    assert.deepEqual(s.conversations[0].messages, [m]);
  });
});
