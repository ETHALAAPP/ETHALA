import { wilayaOfPlace } from "./algeria";
import { sitterDiscoverable } from "./eligibility";
import { localId, sitterAccount } from "./office";
import { allApplications, applicationProfile, publicationFlags, sitterReviews } from "./repository";
import type { DemoState } from "@/state/demo/reducer";

export type AccountRow = {
  id:string; name:string; owner:boolean; sitterId?:string; wilaya:string|null;
  appId?:string; status?:string; activated?:boolean; visible?:boolean;
};

export function accountFor(state:DemoState, sitterId:string) {
  return state.sitter?.profile.id === sitterId ? localId(state.account) : sitterAccount(sitterId);
}

// No contact fields, photographs, application answers or private messages.
export function directory(state:DemoState) {
  const rows = new Map<string,AccountRow>();
  const local = localId(state.account);
  if (local && state.account) rows.set(local, {
    id:local, name:[state.account.firstName,state.account.lastName].join(" ").trim(), owner:state.capabilities.owner,
    wilaya:state.account.wilayaId, sitterId:state.sitter?.profile.id,
  });
  const apps=allApplications(state);
  if (state.sitter && !apps.includes(state.sitter.application)) apps.push(state.sitter.application);
  for (const app of apps) {
    const id=accountFor(state,app.sitterId);
    if (!id) continue;
    const profile=applicationProfile(state,app);
    const existing=rows.get(id);
    rows.set(id,{
      id, name:existing?.name || [app.general.legalFirstName,app.general.legalLastName].join(" ").trim() || profile?.publicName || id,
      owner:existing?.owner ?? false, sitterId:app.sitterId, wilaya:existing?.wilaya ?? (profile ? wilayaOfPlace(profile) : null),
      appId:app.id, status:app.suspension?"suspended":app.status, activated:publicationFlags(state,app).published,
      visible:sitterDiscoverable(state,app.sitterId),
    });
  }
  return rows;
}

export function reviewIndex(state:DemoState) {
  const ids = new Set([...allApplications(state).map(a=>a.sitterId), ...state.requests.map(r=>r.sitterId), ...state.proposals.map(p=>p.sitterId)]);
  return [...ids].flatMap(id=>sitterReviews(state,id)).map(review=>({
    ...review, authorId:review.isLocal ? localId(state.account) : null,
    careId:review.isLocal ? review.id.replace(/^local-(request|post)-/,"") : null,
    sitterAccountId:accountFor(state,review.sitterId),
  }));
}
