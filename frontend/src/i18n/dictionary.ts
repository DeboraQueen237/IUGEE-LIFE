import { en_common } from "./en/common";
import { en_rules } from "./en/rules";
import { en_context } from "./en/context";
import { en_dashboard } from "./en/dashboard";
import { en_clubs } from "./en/clubs";
import { en_events } from "./en/events";
import { en_finance } from "./en/finance";
import { en_press } from "./en/press";
import { en_opportunities } from "./en/opportunities";
import { en_partners } from "./en/partners";
import { en_discovery } from "./en/discovery";
import { en_passport } from "./en/passport";
import { en_expo } from "./en/expo";
import { en_talentlab } from "./en/talentlab";
import { en_admin } from "./en/admin";
import { en_auth } from "./en/auth";
import { en_seed } from "./en/seed";
import { en_profile } from "./en/profile";
import { en_iugee } from "./en/iugee";

export const EN: Record<string, string> = {
  ...en_common,
  ...en_rules,
  ...en_context,
  ...en_dashboard,
  ...en_clubs,
  ...en_events,
  ...en_finance,
  ...en_press,
  ...en_opportunities,
  ...en_partners,
  ...en_discovery,
  ...en_passport,
  ...en_expo,
  ...en_talentlab,
  ...en_admin,
  ...en_auth,
  ...en_seed,
  ...en_profile,
  ...en_iugee,
};

