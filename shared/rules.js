// Hand-made rules: what counts as a real quest, how quests are grouped, and what to recommend.
const JUNK = new RegExp('^(' + [
  'DialogueTutorial','TG03SP','DA02KillObj','DialogueCidhnaMine','DialogueSolitudeGuardIntro','CW01AOutfitImperial','FavorJarlsMakeFriends','MG01Pointer','TG00MaulHandler','TG00MiscHandler',
  'TGCrownMisc','TGFenceCaravan','MGRejoinQuest','TGBan','WE\\d.*','WEDA02','WI.*','TG04EECHandler','TG04Post','C02','DBEviction','FreeformFalkreathQuest03B','MGR20B','MS11b','MS12b',
  'DLC1Radiant','DLC1VQ05SoulGemHandler','DLC1VQDragonMisc','DLC1VampireTutorial','DLC1VQElderHandler','DLC2SkaalVillageFreeform1','DLC2MHMisc','DLC2RR03Intro','DLC2RR03Priest','DLC2WE.*','DLC2dunKolbjornMiscQST','DLC2TTR4b','DLC2ThirskFFElmusBack',
  'CYRBrumaMS09UncutBackup','CYRDebug.*','CYRWICourier','.*[Pp]restart','CYRBrumaMS04Misc','CYRBrumaMS09MiscA','CYRBrumaHaraldMuseumPointer','CYRBrumaAtienne.*','CYRDunRielleQuest','CYRBrumaFF00',
  'MyrwatchTNE_Quest','DB01_OptionalObjectives','BFF.*','AHLQuestHorses','InigoPlayerJourney','InigoMapMarker','HLIORemiMarker','AK69EasterEggsQuest','AK69.*FollowQuest','ccXB_.*','ARTHLAL.*','ASLAL.*',
  'ccBGSSSE034_Misc_.*','ccBGSSSE001_MiscQuests','ccBGSSSE013_BloodthirstQuest','HYORBookPointerMiscQST','zzz\\w*Guide','WTNoticeboardPointer','CWCampaignObj','CWFortSiege.*','CWObj','CWResolution.*','CWSiege(Attack|Defend)Obj','EC_SS_MQ100Int',
  'ACFMTSWinterholdDialogue','DLC1VQ01MiscObjective',
  // switched off or merged into the world by the modlist (QUESTCHANGES.md)
  'ccMTYSSE001_Quest','ccFFBSSE001_Quest','BGSSSE018_ShadowrendQuest',
].join('|') + ')$');
const RADIANT = /^(MGR(10|11|12|20|21|Rogue)$|TGR|CR\d|BQ\d|Favor(0|1|2[0-4])\d+$|DBrecurring|CWMission|DLC1R[HV]\d|CYRBQ|CYRFGRadiant|zzzAo[Mm](Bounty|Rad)|zzzCrbRadiant|zzzCHrq|zzzPORadiant|ACF(Dragonbridge|Falkreath|Karthwasten|Whiterun)|WTBounty|ccBGSSSE001_Radiant|AK69MegaraBandit|FreeformSkyHavenTempleB|FreeformHighHrothgarA|SolitudeFreeform04|TGLarceny)/;
// quests that never write objectives, so the normal filter would miss them
const FORCE = new Set(['PTMainQuest','FFFinalFarewellQuest','OWWHMainQuest','WDSMainQuest']);
// quests that run through meetings instead of the journal, with what to tell the player if it isn't the usual note
const QUIET = { PAGaiusQuest: '', HTHeartsTollQuest: 'This one runs through visits to Tia and hardly uses the journal. Wait a while, then go back to her cabin.' };
// either/or pairs: [shown by default, alternative]
const ALT = [['CW01A','CW01B'],['CW02A','CW02B'],['DLC1VQ03Hunter','DLC1VQ03Vampire'],['DLC1HunterBaseIntro','DLC1VampireBaseIntro']];
// only reachable by destroying the Dark Brotherhood: listed but not counted
const BRANCH = /^(DBDestroy|zzzPO0)/;
const RENAME = { MGRArniel01: "Arniel's Endeavor, part 1", MGRArniel02: "Arniel's Endeavor, part 2", MGRArniel03: "Arniel's Endeavor, part 3", MGRArniel04: "Arniel's Endeavor, part 4", CWSiegeObj: 'Civil War sieges', CW01A: 'Join the Legion or the Stormcloaks', Favor250: 'Thane of the Reach', FreeformRiftenThane: 'Thane of the Rift', DLC01SoulCairnHorseQuest2: 'Soul Cairn Summon (Arvak)', zzzAoMqOwl: "Spinner's Needle, part 1", zzzCOqOwl: "Spinner's Needle, part 2", TGTQ04: 'Summerset Shadows' };
const SKY = { 1: 'Main Quest', 2: 'College of Winterhold', 3: 'Thieves Guild', 4: 'Dark Brotherhood', 5: 'The Companions', 7: 'Daedric Quests', 9: 'Civil War' };
const MODS = { // owner plugin -> [section, collection]
  'dawnguard.esm': ['Official', 'Dawnguard'], 'dragonborn.esm': ['Official', 'Dragonborn'], 'hearthfires.esm': ['Official', 'Hearthfire'],
  'bsheartland.esm': ['New lands', 'Beyond Skyrim: Bruma'], 'wyrmstooth.esp': ['New lands', 'Wyrmstooth'], 'olenveld.esp': ['New lands', 'Olenveld'], 'siege at icemoth.esp': ['New lands', 'Siege at Icemoth'],
  'vigilant.esm': ['Big quest mods', 'VIGILANT'], 'unslaad.esm': ['Big quest mods', 'UNSLAAD'], 'forgottencity.esp': ['Big quest mods', 'The Forgotten City'], 'evgsirenroot.esm': ['Big quest mods', 'Sirenroot'], 'falkreathshades.esp': ['Big quest mods', 'Gravewind'],
  'penitus_oculatus.esp': ['Big quest mods', 'Penitus Oculatus'], 'heartofthereach.esp': ['Big quest mods', 'Heart of the Reach'], 'thegiftofsaturalia.esp': ['Big quest mods', 'The Gift of Saturalia'], 'skyrim extended cut - saints and seducers.esp': ['Big quest mods', 'Saints & Seducers'],
  'college of winterhold - quest expansion.esp': ['Guilds & stories', 'College of Winterhold'], 'defeat the dragon cult.esp': ['Guilds & stories', 'Dragon Priests'], 'destroy the acolyte priests.esp': ['Guilds & stories', 'Dragon Priests'],
  'gore.esp': ['Followers', 'Gore'], 'gore - vigilant.esp': ['Followers', 'Gore'], 'inigo.esp': ['Followers', 'Inigo'], '018auri.esp': ['Followers', 'Auri'], 'katana.esp': ['Followers', 'Katana'], 'bpufxelzazfollower.esp': ['Followers', 'Xelzaz'], 'hlioremi.esp': ['Followers', 'Remiel'], 'fa01redcapfollower.esp': ['Followers', 'Redcap'], 'fargredcapccgoblinspatch.esp': ['Followers', 'Redcap'],
  'moretosay.esp': ['Around Skyrim', 'More to Say'], 'caught red handed - quest expansion.esp': ['Around Skyrim', 'Favours & small jobs'],
  'ccbgssse001-fish.esm': ['Official', 'Fishing'], 'ccbgssse025-advdsgs.esm': ['Big quest mods', 'Saints & Seducers'],
};
const SECTIONS = ['Guilds & stories', 'Official', 'New lands', 'Big quest mods', 'Followers', 'Around Skyrim'];
function place(q) {
  const o = q.owner.toLowerCase();
  if (o === 'skyrim.esm') {
    if (/^Favor25|^FreeformRiftenThane/.test(q.edid)) return ['Around Skyrim', 'Thane titles'];
    if (/^CW/.test(q.edid)) return ['Guilds & stories', 'Civil War'];
    if (/^MGR/.test(q.edid)) return ['Guilds & stories', 'College of Winterhold'];
    if (/^DB/.test(q.edid)) return ['Guilds & stories', 'Dark Brotherhood'];
    if (/^TG/.test(q.edid)) return ['Guilds & stories', 'Thieves Guild'];
    return SKY[q.type] ? ['Guilds & stories', SKY[q.type]] : ['Around Skyrim', q.type === 6 ? 'Favours & small jobs' : 'Side quests'];
  }
  if (MODS[o]) return MODS[o];
  if (o.startsWith('cc')) return ['Official', 'Creation Club'];
  return ['Around Skyrim', 'Short quest mods'];
}
// Start hints. Level gates and conditions come from Nordic Souls' QUESTCHANGES.md / GAMEPLAYGUIDE.md.
const HINT = {
  HTHeartsTollQuest: "Talk to Tia in the Lumberjack's Cabin, west of the Guardian Stones.",
  zzzAoMMq00: 'Level 25, with The House of Horrors and Kindred Judgment finished. Talk to Altano at the Windpeak Inn in Dawnstar.',
  zzzCrbMq01: 'Finish Dragonslayer, VIGILANT through Act 4, and Sacred Anatomancer.',
  DA15: 'Level 25. Ask Corpulus Vinius at the Winking Skeever in Solitude for rumours.',
  EVGSirenrootQuest: "No level requirement. Speak to Frissa Black-Briar at Elgrim's Elixirs in Riften.",
  GRVEMainQuest01: 'Level 25+ recommended. Enter the abandoned homestead just northwest of Roadside Ruins in Falkreath. You will be trapped inside.',
  HYORdunIcemothQST: 'Go to the Old Wooden Jetty on the far north-western beach of Skyrim.',
  aaaHOTRQuest: 'Talk to Gwilym, a priest in the Silver-Blood Inn, Markarth.', BABreathingAbyssQuest: 'Meet the scholar Manias near Winterhold.', TCMSheoTreeQuest: "Look for a note near Shor's Stone.",
  DDClavicusVileQuest: 'Find the cabin in the swamps of Morthal.', zzzPO00: 'Only opens if you destroy the Dark Brotherhood.', DBDestroy: 'Alternative ending to the Dark Brotherhood.', Sat_TheGiftofSaturalia: 'Help Niklas the Trader.',
  CYRSkyrimBorderGateTopLevelQuest: "Take the south-eastern road from Helgen's eastern gate to Pale Pass and convince Legate Centos Durius to let you through.",
  ccBGSSSE067_Quest: 'Level 50.', ccASVSSE001_Quest: 'Level 36.', ccBGSSSE005_MainQuest: 'Level 40.', ccBGSSSE021_LordsMailQuest: 'Level 42.', ccBGSSSE020_Quest: "Finish Scoundrel's Folly (Thieves Guild).", ccBGSSSE038_Quest: 'Level 36, with the Thieves Guild finished.', ccBGSSSE069_Quest: 'Level 25.', ccBGSSSE013_AquisitionQuest: 'Level 30. The note is on the pillar outside the canal.', ccBGSSSE016_UmbraMainQuest: 'Level 35.', ccBGSSSE008_Quest: 'Level 35.', ccMTYSSE002_Quest: 'Level 18.', ccEDHSSE003_Quest: 'Level 30.',
  EC_SS_MQ101: 'Level 30, with The Mind of Madness finished. Go to Solitude.', ccEEJSSE004_Quest: 'Finish The Silver Hand, then buy it from the steward in Markarth.', ccEEJSSE003_HouseQuest: 'Become Guildmaster of the Thieves Guild.', ccEEJSSE002_MageTowerQuest: 'Buy it from Tolfdir. You need 250 magicka for the seal.', ccRMSSSE001_Quest: 'Finish the Conjuration Ritual Spell.',
  DLC2MQ01: 'Level 20, after The Throat of the World.', HD1GoreMeet: 'Peaks Shade Tower, outside Falkreath.', InigoBadVibrations: 'Find Inigo in the Riften prison.', AK69KatanaPersonalQuest: 'Find Katana at the Winking Skeever, Solitude.', '018AuriFriendQuest': 'Find Auri in the Falkreath pine forest.', FA01RedcapArmorQ: "Find Redcap in the basement of Anise's Cabin.",
};
// Recommendations, best first. `goal` = quests that finish this thread, `need` = prerequisites (quest ids),
// `plainNeed` = the prerequisites when the save is not Nordic Souls, if the modlist changed them,
// `lvl` = minimum level in Nordic Souls, `now` = which active quests may be shown as the current step,
// `plain` = the reason to show when the save is not Nordic Souls, so it never names a mod the player does not have
const REC = [
  { col: 'Main Quest', title: 'Finish the main quest', now: /^MQ/, goal: ['MQ305'], why: 'It gives you the shouts, opens the Dragonborn story and is needed for UNSLAAD.', plain: 'It gives you the shouts and opens the Dragonborn story.', how: 'Follow the main quest in your journal until Alduin is defeated.' },
  { col: 'VIGILANT', title: 'Start VIGILANT', now: /^zzzAoMMq/, goal: ['zzzAoMMq10'], need: ['DA10', 'DLC1VQ08'], lvl: 25, why: 'One of the biggest Skyrim quest mods, and the gate to UNSLAAD.', how: 'Talk to Altano at the Windpeak Inn in Dawnstar. Expect a dark, Souls-like story across four acts.' },
  { col: 'The Forgotten City', title: 'Answer Cassia\'s letter', goal: ['000FCQuest01'], lvl: 25, why: 'A 6–8 hour time-loop murder mystery that is mostly talking and detective work. Good as a break from dungeons.', how: 'Follow the quest marker to Cassia in the forgotten ruins.' },
  { col: 'Dawnguard', title: 'Finish Dawnguard', now: /^DLC1(VQ|Hunter|Vampire)/, goal: ['DLC1VQ08'], why: 'A full second story about the vampires, and one of the steps towards VIGILANT.', plain: 'A full second story about the vampires. You choose which side to join.', how: 'Find Fort Dawnguard, in the canyon east of Riften.' },
  { col: 'College of Winterhold', title: 'Finish the College of Winterhold', now: /^MG0\d/, goal: ['MG08'], why: 'A compact guild story that also gives mages their trainers and best spells.', how: 'Talk to Faralda at the bridge in Winterhold to join.' },
  { col: 'Siege at Icemoth', title: 'Sail to Icemoth', goal: ['HYORdunIcemothQST'], why: 'A compact new island chain in the Sea of Ghosts with its own Black Book.', how: 'Travel to the Old Wooden Jetty on the far north-western beach.' },
  { col: 'Dragonborn', title: 'Go to Solstheim', goal: ['DLC2MQ06'], need: ['MQ204'], plainNeed: ['MQ105'], lvl: 20, why: 'A whole new island with its own main story, side quests and Black Books.', how: 'Take the ship from Windhelm.' },
  { col: 'Thieves Guild', title: 'Finish the Thieves Guild', now: /^TG0\d/, goal: ['TG09'], why: 'One of the longest guild stories. It also unlocks several Creation Club quests.', plain: 'One of the longest guild stories, with its own hideout and gear.', how: 'Talk to Brynjolf in the Riften market to join.' },
  { col: 'Sirenroot', title: 'Dive into Sirenroot', goal: ['EVGSirenrootQuest'], why: 'A single polished dungeon with puzzles and platforming around changing water levels.', how: "Speak to Frissa Black-Briar at Elgrim's Elixirs in Riften." },
  { col: 'The Companions', title: 'Finish the Companions', now: /^C0\d/, goal: ['C06'], why: 'A short warrior guild story. Going past the midpoint makes you a werewolf.', how: 'Talk to Kodlak Whitemane in Jorrvaskr, Whiterun, to join.' },
  { col: 'Daedric Quests', title: 'Visit the Mind of Madness', now: /^DA15/, goal: ['DA15'], lvl: 25, why: 'Sheogorath\'s strange little quest. It also leads to Saints & Seducers Extended Cut.', plain: 'Sheogorath\'s strange little quest, set inside somebody\'s head.', how: 'Look for the beggar Dervenin in Solitude.' },
  { col: 'Saints & Seducers', title: 'Enter the Isle of Madness', goal: ['EC_SS_MQ102'], need: ['DA15'], lvl: 30, why: 'The extended Saints & Seducers story.', how: 'Go to Solitude.' },
  { col: 'Beyond Skyrim: Bruma', title: 'Cross into Cyrodiil', goal: ['CYRBrumaMS11'], why: 'A whole county with dozens of quests of its own.', how: 'Take the road south-east from Helgen to Pale Pass, then convince the Legate at the gate.' },
  { col: 'Dragon Priests', title: 'Hunt the dragon priests', goal: ['DCQuest'], why: 'A completionist hunt for all the named masks.', how: 'Work through the list in your journal, then visit Labyrinthian.' },
  { col: 'Gravewind', title: 'Enter Gravewind', goal: ['GRVEDestroyRealm01'], lvl: 25, why: 'A short horror story in a house that should not be there.', how: 'Northwest of Roadside Ruins in Falkreath. You get locked in, so bring supplies.' },
  { col: 'Dark Brotherhood', title: 'Choose: join or destroy the Dark Brotherhood', goal: ['DB11', 'DBDestroy'], any: true, why: 'Joining gives the full questline. Destroying them ends it early. You cannot do both, so save first.', how: 'Talk to Aventus Aretino in Windhelm.' },
  { col: 'UNSLAAD', title: 'Finish with UNSLAAD', goal: ['zzzCrbMq10'], need: ['MQ305', 'zzzAoMMq10', 'zzzAoMSubQ02'], lvl: 25, why: 'A fitting last quest for a character who has done everything else.', how: 'Finish VIGILANT and Sacred Anatomancer first.' },
];
// Plugins that come with the game itself: a save with nothing else is an unmodded one
const OFFICIAL = /^(skyrim|update|dawnguard|hearthfires|dragonborn)\.esm$|^_resourcepack\.esl$|^cc\w{3}sse\d{3}[-_].+\.es[lm]$/i;
// Creation Club packs that only add items or settings, so there is no quest to miss: Curios, Survival Mode, Camping
const NO_QUESTS = /^cc(bgssse037|qdrsse00[12])[-_]/i;
export { OFFICIAL, NO_QUESTS, JUNK, RADIANT, FORCE, QUIET, ALT, BRANCH, RENAME, SECTIONS, place, HINT, REC };
