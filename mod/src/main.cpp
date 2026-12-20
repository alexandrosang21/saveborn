// Saveborn in Skyrim: one key opens the quest journal over the game. This side only reads quests, it never changes them.
// The page itself is mod/view. The two talk through: saveborn(json) to the page, and sbClose() and sbKeep(plan) back.
#include "pch.h"

namespace
{
	constexpr auto VIEW = "Saveborn/index.html";
	const std::filesystem::path SETTINGS = "Data/SKSE/Plugins/Saveborn.ini", PLAN = "Data/SKSE/Plugins/Saveborn-plan.json";

	PRISMA_UI_API::IVPrismaUI1* prisma = nullptr;
	PrismaView view = 0;
	std::atomic_bool ready = false;
	std::uint32_t openKey = 0x40;  // F6

	// Mods may store text in an older encoding, and JSON has to be UTF-8
	bool IsUtf8(std::string_view s)
	{
		for (std::size_t i = 0; i < s.size();) {
			const auto c = static_cast<unsigned char>(s[i]);
			const std::size_t n = c < 0x80 ? 1 : (c >= 0xC2 && c < 0xE0) ? 2 : (c & 0xF0) == 0xE0 ? 3 : (c >= 0xF0 && c < 0xF5) ? 4 : 0;
			if (!n || i + n > s.size()) return false;
			for (std::size_t k = 1; k < n; k++) if ((static_cast<unsigned char>(s[i + k]) & 0xC0) != 0x80) return false;
			i += n;
		}
		return true;
	}
	void Text(std::string& out, const char* text)
	{
		const std::string_view s = text ? text : "";
		const bool utf8 = IsUtf8(s);
		out += '"';
		for (const char ch : s) {
			const auto c = static_cast<unsigned char>(ch);
			if (c == '"' || c == '\\') { out += '\\'; out += ch; }
			else if (c < 0x20) out += std::format("\\u{:04x}", static_cast<unsigned>(c));
			else if (c >= 0x80 && !utf8) { out += static_cast<char>(0xC0 | c >> 6); out += static_cast<char>(0x80 | (c & 0x3F)); }
			else out += ch;
		}
		out += '"';
	}
	// Writes the comma between items
	struct List
	{
		std::string& out;
		bool first = true;
		std::string& Next() { if (!first) out += ','; first = false; return out; }
	};

	// [plugin, id, editor id, name, type, flags, [[step, state, text]], {name tag: number}, {number: name}, {global: value}, [stages reached]]
	// The same facts that the save reader finds in a save, see shared/save.js
	void Quest(std::string& out, RE::TESQuest* quest, const RE::TESFile* file)
	{
		out += '['; Text(out, file->fileName); out += std::format(",{},", quest->GetLocalFormID());
		Text(out, quest->GetFormEditorID()); out += ','; Text(out, quest->GetFullName());
		out += std::format(",{},{},[", static_cast<int>(quest->data.questType.underlying()), static_cast<int>(quest->data.flags.underlying()));
		List steps{ out };
		for (const auto* o : quest->objectives) {
			if (!o) continue;
			steps.Next() += std::format("[{},{},", o->index, static_cast<int>(o->state.underlying())); Text(out, o->displayText.c_str()); out += ']';
		}
		out += "],{";
		const bool begun = quest->data.flags.underlying() & 0x43;  // running, done or failed: only these have names filled in
		List tags{ out };
		if (begun) for (const auto* a : quest->aliases) {
			if (!a || a->aliasName.empty()) continue;
			Text(tags.Next(), a->aliasName.c_str()); out += std::format(":{}", a->aliasID);
		}
		out += "},{";
		const RE::BGSQuestInstanceText* now = nullptr;
		if (begun) for (const auto* i : quest->instanceData) if (i && (!now || i->id == quest->currentInstanceID)) now = i;
		List names{ out };
		if (now) for (const auto& s : now->stringData) {
			const auto* form = RE::TESForm::LookupByID(s.fullNameFormID);
			if (form) { names.Next() += std::format("\"{}\":", s.aliasID); Text(out, form->GetName()); }
		}
		out += "},{";
		List values{ out };
		if (now) for (const auto& v : now->valueData) if (v.global) { Text(values.Next(), v.global->GetFormEditorID()); out += std::format(":{}", static_cast<int>(v.value)); }
		out += "},[";
		List stages{ out };
		if (quest->executedStages) for (const auto& s : *quest->executedStages) stages.Next() += std::to_string(s.data.index);
		out += "]]";
	}

	std::string Collect()
	{
		std::string out = "{\"name\":";
		auto* player = RE::PlayerCharacter::GetSingleton();
		auto* data = RE::TESDataHandler::GetSingleton();
		const auto* race = player->GetRace();
		const auto* place = player->GetCurrentLocation();
		Text(out, player->GetName()); out += std::format(",\"level\":{},\"race\":", player->GetLevel());
		Text(out, race ? race->GetName() : ""); out += ",\"place\":"; Text(out, place ? place->GetName() : "");
		out += ",\"plugins\":[";
		List plugins{ out };
		const auto add = [&](RE::TESFile* const* files, std::size_t count) { for (std::size_t i = 0; files && i < count; i++) if (files[i]) Text(plugins.Next(), files[i]->fileName); };
		add(data->GetLoadedMods(), data->GetLoadedModCount());
		add(data->GetLoadedLightMods(), data->GetLoadedLightModCount());
		out += "],\"quests\":[";
		List quests{ out };
		for (auto* q : data->GetFormArray<RE::TESQuest>()) {
			const auto* file = q ? q->GetFile(0) : nullptr;
			const char* name = file ? q->GetFullName() : nullptr;
			if (name && *name) Quest(quests.Next(), q, file);
		}
		out += "],\"plan\":";
		std::ifstream in(PLAN, std::ios::binary);
		const std::string plan{ std::istreambuf_iterator<char>(in), {} };
		Text(out, plan.c_str()); out += '}';
		return out;
	}

	void Open()
	{
		auto* ui = RE::UI::GetSingleton();
		if (!prisma || !ready) { RE::SendHUDMessage::ShowHUDMessage(prisma ? "Saveborn is still loading." : "Saveborn needs the mod Prisma UI."); return; }
		if (ui->GameIsPaused() || ui->IsMenuOpen(RE::MainMenu::MENU_NAME) || ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) || prisma->HasAnyActiveFocus()) return;
		prisma->InteropCall(view, "saveborn", Collect().c_str());
		prisma->Show(view);
		prisma->Focus(view, true);
	}
	void Close()
	{
		if (prisma && ready && !prisma->IsHidden(view)) prisma->Hide(view);  // also gives the controls back to the game
	}

	class Keys : public RE::BSTEventSink<RE::InputEvent*>
	{
	public:
		RE::BSEventNotifyControl ProcessEvent(RE::InputEvent* const* events, RE::BSTEventSource<RE::InputEvent*>*) override
		{
			for (auto* e = events ? *events : nullptr; e; e = e->next) {
				const auto* button = e->AsButtonEvent();
				if (!button || e->GetDevice() != RE::INPUT_DEVICE::kKeyboard || button->GetIDCode() != openKey || !button->IsDown()) continue;
				SKSE::GetTaskInterface()->AddTask([] { if (prisma && ready && prisma->HasFocus(view)) Close(); else Open(); });
			}
			return RE::BSEventNotifyControl::kContinue;
		}
	};

	void ReadSettings()
	{
		std::ifstream in(SETTINGS);
		for (std::string line; std::getline(in, line);) {
			if (!line.starts_with("Key=")) continue;
			try { openKey = std::stoul(line.substr(4), nullptr, 0); } catch (...) { SKSE::log::warn("Saveborn.ini: {} is not a key code", line); }
		}
	}

	void OnMessage(SKSE::MessagingInterface::Message* message)
	{
		if (message->type != SKSE::MessagingInterface::kDataLoaded) return;
		ReadSettings();
		static Keys keys;
		RE::BSInputDeviceManager::GetSingleton()->AddEventSink(&keys);
		prisma = static_cast<PRISMA_UI_API::IVPrismaUI1*>(PRISMA_UI_API::RequestPluginAPI());
		if (!prisma) { SKSE::log::error("Prisma UI was not found"); return; }
		view = prisma->CreateView(VIEW, [](PrismaView v) { prisma->Hide(v); ready = true; SKSE::log::info("The journal is ready"); });
		prisma->RegisterJSListener(view, "sbClose", [](const char*) { SKSE::GetTaskInterface()->AddTask(Close); });
		prisma->RegisterJSListener(view, "sbKeep", [](const char* plan) { std::ofstream(PLAN, std::ios::binary) << (plan ? plan : "[]"); });
	}
}

SKSE_PLUGIN_LOAD(const SKSE::LoadInterface* skse)
{
	SKSE::Init(skse);
	return SKSE::GetMessagingInterface()->RegisterListener(OnMessage);
}
