import { DirectionProvider } from "@radix-ui/react-direction";
import ProfileRouter from "@/components/explore/ProfileRouter";
import { Navigate, Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ScreenMotion } from "@/components/shared/screen-motion";
import { SitterPostDetail, SitterProfile } from "@/components/layout/Cover";
import Layout from "@/components/layout/Layout";
import SessionGate from "@/components/layout/SessionGate";
import SpaceTheme from "@/components/layout/SpaceTheme";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import DemoProvider from "@/state/demo/DemoProvider";

import { Suspense, useEffect } from "react";

import RouteLoading from "@/components/shared/RouteLoading";
import { Account, Index, Messages, Notifications, OwnerRequests, SitterFeed, SitterRequests, DECK_PAGES } from "@/components/layout/deck/pages";
import { watchFrames } from "@/lib/performance";
import { screen, type Screen } from "@/lib/screen";
import { fetchSpaceArt } from "@/components/entry/space-art";
import { liftCover, screenSettled } from "@/lib/start";
import { useDemo } from "@/state/demo/context";

/* Every screen is a file of its own (Audit 1.3 LOT 09): a phone on a slow
   network downloads the one it opens, not every form of the sitter's space.
   Named exports are mapped to `default` for `screen`. */
const NotFound = screen(() => import("./pages/NotFound"));
/* Former addresses that need their query to know where they lead now. */
const former = (name: "FormerNeed" | "FormerPet" | "FormerProposal" | "FormerRequest" | "FormerSitter") =>
  screen(() => import("@/pages/FormerAddresses").then((m) => ({ default: m[name] })));
const FormerNeed = former("FormerNeed");
const FormerPet = former("FormerPet");
const FormerProposal = former("FormerProposal");
const FormerRequest = former("FormerRequest");
const FormerSitter = former("FormerSitter");
const Search = screen(() => import("@/pages/Search"));
const Policies = screen(() => import("@/pages/Policies"));
const Help = screen(() => import("@/pages/Help"));
const Settings = screen(() => import("@/pages/Settings"));
const Welcome = screen(() => import("@/pages/onboarding/Welcome"));
const Start = screen(() => import("@/pages/onboarding/Start"));
const registerScreen = (name: "RegisterStart" | "RegisterStepScreen" | "Login") =>
  screen(() => import("@/pages/onboarding/Register").then((m) => ({ default: m[name] })));
const RegisterStart = registerScreen("RegisterStart");
const RegisterStepScreen = registerScreen("RegisterStepScreen");
const Login = registerScreen("Login");
const NeedCare = screen(() => import("@/pages/owner/need/NeedCare"));
const OwnerPostDetail = screen(() => import("@/pages/owner/OwnerPostDetail"));
const Auth = screen(() => import("@/pages/Auth"));
const OwnerAccount = screen(() => import("@/pages/owner/OwnerAccount"));
const OwnerRequestDetail = screen(() => import("@/pages/owner/OwnerRequestDetail"));
const SitterStart = screen(() => import("@/pages/sitter/SitterStart"));
/* ETHALA 1.2 — the admission application. */
const applyStep = (name: "ApplyIdentity" | "ApplyContact" | "ApplyArea") =>
  screen(() => import("@/pages/sitter/apply/ApplyGeneral").then((m) => ({ default: m[name] })));
const ApplyIdentity = applyStep("ApplyIdentity");
const ApplyContact = applyStep("ApplyContact");
const ApplyArea = applyStep("ApplyArea");
const ApplyQuiz = screen(() => import("@/pages/sitter/apply/ApplyQuiz"));
const ApplyDocuments = screen(() => import("@/pages/sitter/apply/ApplyDocuments"));
const ApplySubmit = screen(() => import("@/pages/sitter/apply/ApplySubmit"));
/* ETHALA 1.2 — the admin demo. */
const adminShell = (name: "AdminLayout" | "AdminLogin" | "AdminSettings") =>
  screen(() => import("@/pages/admin/AdminShell").then((m) => ({ default: m[name] })));
const AdminLayout = adminShell("AdminLayout");
const AdminLogin = adminShell("AdminLogin");
const AdminSettings = adminShell("AdminSettings");
const adminPage = (name: "AdminOverview" | "AdminApplications" | "AdminReviews") =>
  screen(() => import("@/pages/admin/AdminPages").then((m) => ({ default: m[name] })));
const AdminOverview = adminPage("AdminOverview");
const AdminApplications = adminPage("AdminApplications");
const AdminUsers = screen(() => import("@/pages/admin/Directory"));
const AdminMessages = screen(() => import("@/pages/admin/Directory").then(m=>({default:m.AdminMessages})));
const AdminReviews = adminPage("AdminReviews");
const AdminDossier = screen(() => import("@/pages/admin/AdminDossier"));
const builderStep = (
  name: "StepAbout" | "StepServices" | "StepAnimals" | "StepHousing" | "StepLimits" | "StepAvailability",
) => screen(() => import("@/pages/sitter/SitterBuilder").then((m) => ({ default: m[name] })));
const StepAbout = builderStep("StepAbout");
const StepServices = builderStep("StepServices");
const StepAnimals = builderStep("StepAnimals");
const StepHousing = builderStep("StepHousing");
const StepLimits = builderStep("StepLimits");
const StepAvailability = builderStep("StepAvailability");
const SitterProfileHome = screen(() => import("@/pages/sitter/SitterProfileHome"));
const sectionStep = (name: "SectionCare" | "SectionExperience" | "SectionProfessional") =>
  screen(() => import("@/pages/sitter/SitterSections").then((m) => ({ default: m[name] })));
const SectionCare = sectionStep("SectionCare");
const SectionExperience = sectionStep("SectionExperience");
const SectionProfessional = sectionStep("SectionProfessional");
const SitterTrust = screen(() => import("@/pages/sitter/SitterTrust"));

/** The files the first drawing needs, asked for before it (main.tsx): the
    screen itself comes up, never its placeholder first. */
export function firstScreen(): Promise<unknown> {
  const { pathname } = window.location;
  const needed: Screen | undefined = { "/welcome": Welcome, "/login": Login, ...DECK_PAGES }[pathname];
  return needed?.load() ?? Promise.resolve();
}

/* What a person is likely to open next, most likely first. */
const SHARED = [Messages, Notifications, Account, Settings];
const AHEAD = {
  visitor: [RegisterStart, Login, Start],
  owner: [Index, Search, SitterProfile, OwnerRequests, ...SHARED, OwnerRequestDetail, OwnerPostDetail],
  sitter: [SitterFeed, SitterPostDetail, SitterRequests, SitterProfileHome, ...SHARED],
};

/**
 * Fetches the other screens of the space in use, one after another, once the
 * first has everything it shows. The other space is fetched when it is
 * opened. Then the files kept for offline, for the same reason: nothing may
 * compete with the screen a person is waiting for. A data saver fetches
 * nothing it was not asked for.
 */
function AheadOfTime() {
  const { state } = useDemo();
  const who = !state.account || !state.signedIn ? "visitor" : state.activeWorkspace;
  useEffect(() => {
    let stopped = false;
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    void screenSettled().then(async () => {
      if (stopped) return;
      /* The other ground's zellige too: the two crossfade (index.css). */
      document.documentElement.dataset.settled = "";
      for (const page of saving ? [] : AHEAD[who]) {
        if (stopped) return;
        await page.load().catch(() => undefined);
      }
      if (!saving && who !== "visitor") await fetchSpaceArt();
      if (import.meta.env.PROD && "serviceWorker" in navigator) {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
      }
    });
    return () => { stopped = true; };
  }, [who]);
  return null;
}

/**
 * Routes come in two shapes.
 *
 *  - Browsable screens sit inside the `Layout` route and get the header and
 *    the navigation bar.
 *  - Flow screens own the full viewport, carry their own back control and
 *    their own action bar, and must not also show site chrome, so they are
 *    registered outside the layout route.
 *
 * Public sitter profiles live under `/sitters/:id`; `/sitter/*` is the
 * sitter's own area. Keeping the two apart means no static sitter route can
 * ever be shadowed by a profile id.
 */
const App = () => {
  const { i18n } = useTranslation();
  useEffect(() => {
    /* The welcome lifts it itself; any other screen must not wait under it. */
    const late = window.setTimeout(liftCover, 1500);
    const stop = watchFrames();
    return () => { window.clearTimeout(late); stop(); };
  }, []);
  /* Radix reads its own context, not `<html dir>`. Without this the roving
     focus in every radio group has its arrow keys reversed in Arabic, and
     `align="end"` on a Select aligns to the wrong edge. */
  const dir = i18n.language?.startsWith("ar") ? "rtl" : "ltr";

  return (
  <ErrorBoundary>
    <DirectionProvider dir={dir}>
      <ProfileRouter>
        <DemoProvider>
          <SpaceTheme />
          <AheadOfTime />
          <Suspense fallback={<RouteLoading />}>
          <SessionGate>
          <ScreenMotion>
          <Routes>
            {/* Flow screens: full viewport, own back control, own action bar,
                no site chrome. */}
            <Route path="/welcome" element={<Welcome />} />
            {/* Nidz 1.7 §3–4: opening an account (three journeys), signing
                in to the account this device holds, and the first choice of
                activity once the account exists. */}
            <Route path="/register" element={<RegisterStart />} />
            <Route path="/register/:step" element={<RegisterStepScreen />} />
            <Route path="/login" element={<Login />} />
            <Route path="/start" element={<Start />} />
            <Route path="/owner/posts/:id/edit" element={<NeedCare />} />
            <Route path="/owner/need/pet" element={<Navigate to="/" replace />} />
            <Route path="/owner/need/breed" element={<Navigate to="/?panel=add" replace />} />
            <Route path="/owner/need/about" element={<Navigate to="/?panel=add" replace />} />
            <Route path="/owner/need/:step" element={<FormerNeed />} />
            <Route path="/sitter/posts/:id/propose" element={<FormerProposal />} />
            {/* The sign-in gateway and the quick owner account. Both are flow
                screens: they own the viewport and carry their own action bar,
                and neither should sit under site chrome offering to navigate
                away mid-decision. */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/owner/account" element={<OwnerAccount />} />
            <Route path="/owner/pets/new" element={<FormerPet />} />
            <Route path="/owner/pets/:id" element={<FormerPet />} />
            <Route path="/owner/request/:sitterId" element={<FormerRequest />} />
            <Route path="/owner/request/:sitterId/:step" element={<FormerRequest />} />

            <Route path="/sitter/start" element={<SitterStart />} />
            {/* ETHALA 1.2: the join steps became the application's general
                information. The old addresses still resolve. */}
            <Route path="/sitter/join/name" element={<Navigate to="/sitter/apply/identity" replace />} />
            <Route path="/sitter/join/phone" element={<Navigate to="/sitter/apply/contact" replace />} />
            <Route path="/sitter/join/verify" element={<Navigate to="/sitter/apply/contact" replace />} />
            <Route path="/sitter/join/location" element={<Navigate to="/sitter/apply/area" replace />} />
            {/* The admin demo: its own session and layout, no site chrome. */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="applications/:id" element={<AdminDossier />} />
              <Route path="sitters" element={<Navigate to="/admin/users" replace />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
            <Route path="/sitter/trust" element={<SitterTrust />} />
            <Route path="/sitter/published" element={<Navigate to="/sitter/profile" replace />} />

            <Route element={<Layout />}>
              <Route path="/" element={<Index />} />
              {/* Mes animaux is part of Accueil since 1.7 (§15.1). */}
              <Route path="/owner/pets" element={<Navigate to="/" replace />} />
              <Route path="/pets" element={<Navigate to="/" replace />} />
              <Route path="/search" element={<Search />} />
              {/* What a card opens is drawn by the shell itself (`Cover`): it
                  is made under the page it will cover. */}
              <Route path="/sitters/:id" element={null} />
              {/* The legacy registration page promised a verification ETHALA
                  cannot perform. The flow that replaced it starts here. */}
              <Route path="/sitter/register" element={<Navigate to="/sitter/start" replace />} />
              <Route path="/sitter/feed" element={<SitterFeed />} />
              <Route path="/sitter/posts/:id" element={null} />
              <Route path="/sitter/requests" element={<SitterRequests />} />
              {/* « Mon profil pet-sitter »: one page. Its sections, the steps
                  of the application and the preview keep their addresses, and
                  open beside the list — a sheet over it on a phone — the way
                  an animal's sheet does (ETHALA 2.0). */}
              <Route element={<SitterProfileHome />}>
                <Route path="/sitter/profile" element={null} />
                <Route path="/sitter/apply/identity" element={<ApplyIdentity />} />
                <Route path="/sitter/apply/contact" element={<ApplyContact />} />
                <Route path="/sitter/apply/area" element={<ApplyArea />} />
                <Route path="/sitter/apply/quiz" element={<ApplyQuiz />} />
                <Route path="/sitter/apply/documents" element={<ApplyDocuments />} />
                <Route path="/sitter/apply/submit" element={<ApplySubmit />} />
                <Route path="/sitter/profile/about" element={<StepAbout />} />
                <Route path="/sitter/profile/experience" element={<SectionExperience />} />
                <Route path="/sitter/profile/professional" element={<SectionProfessional />} />
                <Route path="/sitter/profile/services" element={<StepServices />} />
                <Route path="/sitter/profile/animals" element={<StepAnimals />} />
                <Route path="/sitter/profile/housing" element={<StepHousing />} />
                <Route path="/sitter/profile/care" element={<SectionCare />} />
                <Route path="/sitter/profile/limits" element={<StepLimits />} />
                <Route path="/sitter/profile/availability" element={<StepAvailability />} />
                <Route path="/sitter/preview" element={null} />
              </Route>
              <Route path="/book/:listingId" element={<Navigate to="/search" replace />} />
              <Route path="/chat/:bookingId" element={<Navigate to="/messages" replace />} />
              <Route path="/owner/requests" element={<OwnerRequests />} />
              <Route path="/owner/requests/:id" element={<OwnerRequestDetail />} />
              <Route path="/owner/posts/:id" element={<OwnerPostDetail />} />
              <Route path="/owner/bookings" element={<Navigate to="/owner/requests" replace />} />
              <Route path="/sitter/dashboard" element={<Navigate to="/sitter/requests" replace />} />
              <Route path="/policies" element={<Policies />} />
              <Route path="/help" element={<Help />} />
              <Route path="/contact" element={<Help />} />
              <Route path="/about" element={<Help />} />
              <Route path="/how-it-works" element={<Help />} />
              <Route path="/services" element={<Help />} />
              <Route path="/privacy" element={<Policies />} />
              <Route path="/terms" element={<Policies />} />
              <Route path="/legal" element={<Policies />} />
              {/* "Compte": shared by both spaces — it follows whichever is active
                  rather than belonging to one. Since 1.6 it is the person
                  (identity, animals, the two spaces, help), and "Paramètres"
                  is its own screen behind the gear at its top-right
                  (language, security and privacy, the reset, test tools).
                  `/settings` keeps resolving, so old links and the gear on
                  every flow step still land on the language choice. */}
              <Route path="/account" element={<Account />} />
              {/* One route, so the rail stays mounted while the section beside
                  it changes (ETHALA 1.5, D06). */}
              <Route path="/settings/help" element={<Help />} />
              <Route path="/settings/:section?" element={<Settings />} />
              {/* Local conversations and the notifications slot (1.4). A
                  conversation keeps its own address; from 1024 px it opens
                  beside the list, below that it is a screen of its own drawn
                  without the shell (ETHALA 1.5, D05 — see Layout). */}
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/messages/:id" element={<Messages />} />
              <Route path="/messages/to/:sitterId" element={<Messages />} />
              {/* Profiles moved out of the sitter's own namespace; the old
                  path stays reachable so existing links do not break. */}
              <Route path="/sitter/:id" element={<FormerSitter />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          </ScreenMotion>
          </SessionGate>
          </Suspense>
        </DemoProvider>
      </ProfileRouter>
    </DirectionProvider>
  </ErrorBoundary>
  );
};

export default App;
