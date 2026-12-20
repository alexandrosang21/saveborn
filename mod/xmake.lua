-- Builds Saveborn.dll. GitHub does this (.github/workflows/mod.yml), because it needs Microsoft's C++ compiler.
set_xmakever("3.0.0")
includes("lib/commonlibsse-ng") -- cloned by the workflow, see there for the version
set_project("Saveborn")
set_version("0.1.0")
set_license("GPL-3.0")
set_languages("c++23")
set_encodings("utf-8")
add_defines("UNICODE", "_UNICODE")
add_rules("mode.releasedbg")

target("Saveborn")
    add_rules("commonlibsse-ng.plugin", { name = "Saveborn", author = "alexandrosang21", description = "Your quest journal, over the game" })
    add_deps("commonlibsse-ng")
    add_files("src/*.cpp")
    add_includedirs("src")
    set_pcxxheader("src/pch.h")
