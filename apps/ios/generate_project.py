#!/usr/bin/env python3
"""
Repeatable, zero-dependency generator for PawPulse.xcodeproj:
  - Target 1: PawPulse (iOS App — embeds PawPulseWidgetsExtension.appex + PawPulseWatch.app)
  - Target 2: PawPulseWidgetsExtension (iOS WidgetKit + Dynamic Island Live Activity)
  - Target 3: PawPulseWatch (modern single-target watchOS SwiftUI Companion App)
  - Target 4: PawPulseWatchWidgetsExtension (watchOS Smart Stack + Complications)

Generates both PawPulse.xcscheme (iOS) and PawPulseWatch.xcscheme (watchOS).
"""

import hashlib
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJ_DIR = ROOT / "PawPulse.xcodeproj"
SCHEMES_DIR = PROJ_DIR / "xcshareddata" / "xcschemes"


def pbx_id(seed: str) -> str:
    return hashlib.md5(seed.encode("utf-8")).hexdigest()[:24].upper()


def q(value: str) -> str:
    if value and all(c.isalnum() or c in "._/" for c in value):
        return value
    escaped = value.replace("\\", "\\\\").replace('"', '\\"')
    return f'"{escaped}"'


def file_type_for(rel_path: str) -> str:
    if rel_path.endswith(".swift"):
        return "sourcecode.swift"
    if rel_path.endswith(".xcassets"):
        return "folder.assetcatalog"
    if rel_path.endswith(".plist"):
        return "text.plist.xml"
    if rel_path.endswith(".entitlements"):
        return "text.plist.entitlements"
    if rel_path.endswith(".storekit"):
        return "text"
    return "text"


def collect_swift_files(folder: str, exclude_prefixes: tuple[str, ...] = ()) -> list[str]:
    base = ROOT / folder
    if not base.exists():
        return []
    paths = []
    for p in sorted(base.rglob("*.swift")):
        rel = p.relative_to(ROOT).as_posix()
        if any(rel.startswith(prefix) for prefix in exclude_prefixes):
            continue
        paths.append(rel)
    return paths


def main() -> None:
    app_swift = collect_swift_files("PawPulse")
    shared_swift = collect_swift_files("Shared")
    widget_swift = collect_swift_files("PawPulseWidgets")
    watch_swift = collect_swift_files("PawPulseWatch", exclude_prefixes=("PawPulseWatch/WatchWidgets/",))
    watch_widget_swift = collect_swift_files("PawPulseWatch/WatchWidgets")

    # Only watchOS-safe cross-platform models from Shared/ are compiled into watchOS targets
    # (keeps iOS-only ActivityKit / LiveActivityIntent files cleanly out of watchOS compilation).
    watch_shared_swift = [p for p in shared_swift if os.path.basename(p) == "WatchTransferModels.swift"]

    app_resources = [
        "PawPulse/Assets.xcassets",
        "PawPulse/PawPulse.storekit",
    ]
    watch_resources = [
        "PawPulseWatch/Assets.xcassets",
    ]
    non_build_files = [
        "PawPulse/Info.plist",
        "PawPulse/PawPulse.entitlements",
        "PawPulseWidgets/Info.plist",
        "PawPulseWidgets/PawPulseWidgets.entitlements",
        "PawPulseWatch/Info.plist",
        "PawPulseWatch/PawPulseWatch.entitlements",
        "PawPulseWatch/WatchWidgets/Info.plist",
        "PawPulseWatch/WatchWidgets/PawPulseWatchWidgets.entitlements",
    ]

    all_files = sorted(
        set(
            app_swift
            + shared_swift
            + widget_swift
            + watch_swift
            + watch_widget_swift
            + app_resources
            + watch_resources
            + non_build_files
        )
    )

    # Static IDs
    ID_PROJECT = pbx_id("project")
    ID_MAIN_GROUP = pbx_id("group:main")
    ID_FRAMEWORKS_GROUP = pbx_id("group:frameworks")
    ID_PRODUCTS_GROUP = pbx_id("group:products")

    ID_APP_TARGET = pbx_id("target:PawPulse")
    ID_WIDGET_TARGET = pbx_id("target:PawPulseWidgetsExtension")
    ID_WATCH_TARGET = pbx_id("target:PawPulseWatch")
    ID_WATCH_WIDGET_TARGET = pbx_id("target:PawPulseWatchWidgetsExtension")

    ID_APP_PRODUCT = pbx_id("product:PawPulse.app")
    ID_WIDGET_PRODUCT = pbx_id("product:PawPulseWidgetsExtension.appex")
    ID_WATCH_PRODUCT = pbx_id("product:PawPulseWatch.app")
    ID_WATCH_WIDGET_PRODUCT = pbx_id("product:PawPulseWatchWidgetsExtension.appex")

    ID_WC_FRAMEWORK = pbx_id("framework:WatchConnectivity.framework")
    ID_APP_WC_BF = pbx_id("bf:app:fw:WatchConnectivity")
    ID_WATCH_WC_BF = pbx_id("bf:watch:fw:WatchConnectivity")

    # Build phases
    ID_APP_SOURCES = pbx_id("phase:app:sources")
    ID_APP_RESOURCES = pbx_id("phase:app:resources")
    ID_APP_FRAMEWORKS = pbx_id("phase:app:frameworks")
    ID_APP_EMBED_EXT = pbx_id("phase:app:embed_ext")
    ID_APP_EMBED_WATCH = pbx_id("phase:app:embed_watch")

    ID_WIDGET_SOURCES = pbx_id("phase:widget:sources")
    ID_WIDGET_RESOURCES = pbx_id("phase:widget:resources")
    ID_WIDGET_FRAMEWORKS = pbx_id("phase:widget:frameworks")

    ID_WATCH_SOURCES = pbx_id("phase:watch:sources")
    ID_WATCH_RESOURCES = pbx_id("phase:watch:resources")
    ID_WATCH_FRAMEWORKS = pbx_id("phase:watch:frameworks")
    ID_WATCH_EMBED_EXT = pbx_id("phase:watch:embed_ext")

    ID_WATCH_WIDGET_SOURCES = pbx_id("phase:watch_widget:sources")
    ID_WATCH_WIDGET_RESOURCES = pbx_id("phase:watch_widget:resources")
    ID_WATCH_WIDGET_FRAMEWORKS = pbx_id("phase:watch_widget:frameworks")

    # Embedding build files & dependencies
    ID_WIDGET_EMBED_BUILDFILE = pbx_id("buildfile:embed:widget")
    ID_WATCH_EMBED_BUILDFILE = pbx_id("buildfile:embed:watch")
    ID_WATCH_WIDGET_EMBED_BUILDFILE = pbx_id("buildfile:embed:watch_widget")

    ID_DEP_APP_WIDGET = pbx_id("dependency:app->widget")
    ID_PROXY_WIDGET = pbx_id("proxy:widget")

    ID_DEP_APP_WATCH = pbx_id("dependency:app->watch")
    ID_PROXY_WATCH = pbx_id("proxy:watch")

    ID_DEP_WATCH_WIDGET = pbx_id("dependency:watch->watch_widget")
    ID_PROXY_WATCH_WIDGET = pbx_id("proxy:watch_widget")

    # Configurations
    ID_PROJ_CONFIG_LIST = pbx_id("configlist:project")
    ID_PROJ_DEBUG = pbx_id("config:project:Debug")
    ID_PROJ_RELEASE = pbx_id("config:project:Release")

    ID_APP_CONFIG_LIST = pbx_id("configlist:app")
    ID_APP_DEBUG = pbx_id("config:app:Debug")
    ID_APP_RELEASE = pbx_id("config:app:Release")

    ID_WIDGET_CONFIG_LIST = pbx_id("configlist:widget")
    ID_WIDGET_DEBUG = pbx_id("config:widget:Debug")
    ID_WIDGET_RELEASE = pbx_id("config:widget:Release")

    ID_WATCH_CONFIG_LIST = pbx_id("configlist:watch")
    ID_WATCH_DEBUG = pbx_id("config:watch:Debug")
    ID_WATCH_RELEASE = pbx_id("config:watch:Release")

    ID_WATCH_WIDGET_CONFIG_LIST = pbx_id("configlist:watch_widget")
    ID_WATCH_WIDGET_DEBUG = pbx_id("config:watch_widget:Debug")
    ID_WATCH_WIDGET_RELEASE = pbx_id("config:watch_widget:Release")

    # File references
    file_refs: dict[str, str] = {rel: pbx_id(f"fileref:{rel}") for rel in all_files}

    # Build files per target
    app_source_files = sorted(app_swift + shared_swift)
    widget_source_files = sorted(widget_swift + shared_swift)
    watch_source_files = sorted(watch_swift + watch_shared_swift)
    watch_widget_source_files = sorted(watch_widget_swift + watch_shared_swift)

    app_source_bf = [(pbx_id(f"bf:app:src:{rel}"), rel) for rel in app_source_files]
    app_res_bf = [(pbx_id(f"bf:app:res:{rel}"), rel) for rel in app_resources]
    widget_source_bf = [(pbx_id(f"bf:widget:src:{rel}"), rel) for rel in widget_source_files]
    watch_source_bf = [(pbx_id(f"bf:watch:src:{rel}"), rel) for rel in watch_source_files]
    watch_res_bf = [(pbx_id(f"bf:watch:res:{rel}"), rel) for rel in watch_resources]
    watch_widget_source_bf = [(pbx_id(f"bf:watch_widget:src:{rel}"), rel) for rel in watch_widget_source_files]

    # Build hierarchical PBXGroup tree
    groups: dict[str, dict] = {}

    def ensure_group(path_key: str) -> dict:
        if path_key in groups:
            return groups[path_key]
        name = path_key.split("/")[-1] if path_key else ""
        gid = ID_MAIN_GROUP if path_key == "" else pbx_id(f"group:{path_key}")
        grp = {"id": gid, "name": name, "path": name, "children_groups": [], "children_files": []}
        groups[path_key] = grp
        if path_key != "":
            parent_key = "/".join(path_key.split("/")[:-1])
            parent = ensure_group(parent_key)
            if path_key not in parent["children_groups"]:
                parent["children_groups"].append(path_key)
        return grp

    ensure_group("")
    for rel in all_files:
        parts = rel.split("/")
        parent_key = "/".join(parts[:-1])
        parent = ensure_group(parent_key)
        parent["children_files"].append(rel)

    lines: list[str] = []
    lines.append("// !$*UTF8*$!")
    lines.append("{")
    lines.append("\tarchiveVersion = 1;")
    lines.append("\tclasses = {")
    lines.append("\t};")
    lines.append("\tobjectVersion = 56;")
    lines.append("\tobjects = {")
    lines.append("")

    # PBXBuildFile section
    lines.append("/* Begin PBXBuildFile section */")
    for bf_id, rel in app_source_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    for bf_id, rel in app_res_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Resources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    for bf_id, rel in widget_source_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    for bf_id, rel in watch_source_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    for bf_id, rel in watch_res_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Resources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    for bf_id, rel in watch_widget_source_bf:
        lines.append(f"\t\t{bf_id} /* {os.path.basename(rel)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[rel]} /* {os.path.basename(rel)} */; }};")
    lines.append(
        f"\t\t{ID_APP_WC_BF} /* WatchConnectivity.framework in Frameworks */ = "
        f"{{isa = PBXBuildFile; fileRef = {ID_WC_FRAMEWORK} /* WatchConnectivity.framework */; }};"
    )
    lines.append(
        f"\t\t{ID_WATCH_WC_BF} /* WatchConnectivity.framework in Frameworks */ = "
        f"{{isa = PBXBuildFile; fileRef = {ID_WC_FRAMEWORK} /* WatchConnectivity.framework */; }};"
    )
    lines.append(
        f"\t\t{ID_WIDGET_EMBED_BUILDFILE} /* PawPulseWidgetsExtension.appex in Embed Foundation Extensions */ = "
        f"{{isa = PBXBuildFile; fileRef = {ID_WIDGET_PRODUCT} /* PawPulseWidgetsExtension.appex */; "
        f"settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};"
    )
    lines.append(
        f"\t\t{ID_WATCH_EMBED_BUILDFILE} /* PawPulseWatch.app in Embed Watch Content */ = "
        f"{{isa = PBXBuildFile; fileRef = {ID_WATCH_PRODUCT} /* PawPulseWatch.app */; "
        f"settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};"
    )
    lines.append(
        f"\t\t{ID_WATCH_WIDGET_EMBED_BUILDFILE} /* PawPulseWatchWidgetsExtension.appex in Embed Foundation Extensions */ = "
        f"{{isa = PBXBuildFile; fileRef = {ID_WATCH_WIDGET_PRODUCT} /* PawPulseWatchWidgetsExtension.appex */; "
        f"settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};"
    )
    lines.append("/* End PBXBuildFile section */")
    lines.append("")

    # PBXContainerItemProxy section
    lines.append("/* Begin PBXContainerItemProxy section */")
    for proxy_id, remote_id, remote_name in [
        (ID_PROXY_WIDGET, ID_WIDGET_TARGET, "PawPulseWidgetsExtension"),
        (ID_PROXY_WATCH, ID_WATCH_TARGET, "PawPulseWatch"),
        (ID_PROXY_WATCH_WIDGET, ID_WATCH_WIDGET_TARGET, "PawPulseWatchWidgetsExtension"),
    ]:
        lines.append(f"\t\t{proxy_id} /* PBXContainerItemProxy */ = {{")
        lines.append("\t\t\tisa = PBXContainerItemProxy;")
        lines.append(f"\t\t\tcontainerPortal = {ID_PROJECT} /* Project object */;")
        lines.append("\t\t\tproxyType = 1;")
        lines.append(f"\t\t\tremoteGlobalIDString = {remote_id};")
        lines.append(f"\t\t\tremoteInfo = {remote_name};")
        lines.append("\t\t};")
    lines.append("/* End PBXContainerItemProxy section */")
    lines.append("")

    # PBXCopyFilesBuildPhase section
    lines.append("/* Begin PBXCopyFilesBuildPhase section */")
    lines.append(f"\t\t{ID_APP_EMBED_EXT} /* Embed Foundation Extensions */ = {{")
    lines.append("\t\t\tisa = PBXCopyFilesBuildPhase;")
    lines.append("\t\t\tbuildActionMask = 2147483647;")
    lines.append('\t\t\tdstPath = "";')
    lines.append("\t\t\tdstSubfolderSpec = 13;")
    lines.append("\t\t\tfiles = (")
    lines.append(f"\t\t\t\t{ID_WIDGET_EMBED_BUILDFILE} /* PawPulseWidgetsExtension.appex in Embed Foundation Extensions */,")
    lines.append("\t\t\t);")
    lines.append('\t\t\tname = "Embed Foundation Extensions";')
    lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_APP_EMBED_WATCH} /* Embed Watch Content */ = {{")
    lines.append("\t\t\tisa = PBXCopyFilesBuildPhase;")
    lines.append("\t\t\tbuildActionMask = 2147483647;")
    lines.append('\t\t\tdstPath = "$(CONTENTS_FOLDER_PATH)/Watch";')
    lines.append("\t\t\tdstSubfolderSpec = 16;")
    lines.append("\t\t\tfiles = (")
    lines.append(f"\t\t\t\t{ID_WATCH_EMBED_BUILDFILE} /* PawPulseWatch.app in Embed Watch Content */,")
    lines.append("\t\t\t);")
    lines.append('\t\t\tname = "Embed Watch Content";')
    lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_WATCH_EMBED_EXT} /* Embed Foundation Extensions */ = {{")
    lines.append("\t\t\tisa = PBXCopyFilesBuildPhase;")
    lines.append("\t\t\tbuildActionMask = 2147483647;")
    lines.append('\t\t\tdstPath = "";')
    lines.append("\t\t\tdstSubfolderSpec = 13;")
    lines.append("\t\t\tfiles = (")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_EMBED_BUILDFILE} /* PawPulseWatchWidgetsExtension.appex in Embed Foundation Extensions */,")
    lines.append("\t\t\t);")
    lines.append('\t\t\tname = "Embed Foundation Extensions";')
    lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
    lines.append("\t\t};")
    lines.append("/* End PBXCopyFilesBuildPhase section */")
    lines.append("")

    # PBXFileReference section
    lines.append("/* Begin PBXFileReference section */")
    lines.append(
        f"\t\t{ID_APP_PRODUCT} /* PawPulse.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; "
        f"includeInIndex = 0; path = PawPulse.app; sourceTree = BUILT_PRODUCTS_DIR; }};"
    )
    lines.append(
        f"\t\t{ID_WIDGET_PRODUCT} /* PawPulseWidgetsExtension.appex */ = {{isa = PBXFileReference; "
        f'explicitFileType = "wrapper.app-extension"; includeInIndex = 0; '
        f"path = PawPulseWidgetsExtension.appex; sourceTree = BUILT_PRODUCTS_DIR; }};"
    )
    lines.append(
        f"\t\t{ID_WATCH_PRODUCT} /* PawPulseWatch.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; "
        f"includeInIndex = 0; path = PawPulseWatch.app; sourceTree = BUILT_PRODUCTS_DIR; }};"
    )
    lines.append(
        f"\t\t{ID_WATCH_WIDGET_PRODUCT} /* PawPulseWatchWidgetsExtension.appex */ = {{isa = PBXFileReference; "
        f'explicitFileType = "wrapper.app-extension"; includeInIndex = 0; '
        f"path = PawPulseWatchWidgetsExtension.appex; sourceTree = BUILT_PRODUCTS_DIR; }};"
    )
    lines.append(
        f"\t\t{ID_WC_FRAMEWORK} /* WatchConnectivity.framework */ = {{isa = PBXFileReference; "
        f"lastKnownFileType = wrapper.framework; name = WatchConnectivity.framework; "
        f"path = System/Library/Frameworks/WatchConnectivity.framework; sourceTree = SDKROOT; }};"
    )
    for rel in all_files:
        name = os.path.basename(rel)
        ftype = file_type_for(rel)
        lines.append(
            f"\t\t{file_refs[rel]} /* {name} */ = {{isa = PBXFileReference; "
            f"lastKnownFileType = {q(ftype)}; path = {q(name)}; sourceTree = \"<group>\"; }};"
        )
    lines.append("/* End PBXFileReference section */")
    lines.append("")

    # PBXFrameworksBuildPhase section
    lines.append("/* Begin PBXFrameworksBuildPhase section */")
    for fid, fw_files in [
        (ID_APP_FRAMEWORKS, [(ID_APP_WC_BF, "WatchConnectivity.framework")]),
        (ID_WIDGET_FRAMEWORKS, []),
        (ID_WATCH_FRAMEWORKS, [(ID_WATCH_WC_BF, "WatchConnectivity.framework")]),
        (ID_WATCH_WIDGET_FRAMEWORKS, []),
    ]:
        lines.append(f"\t\t{fid} /* Frameworks */ = {{")
        lines.append("\t\t\tisa = PBXFrameworksBuildPhase;")
        lines.append("\t\t\tbuildActionMask = 2147483647;")
        lines.append("\t\t\tfiles = (")
        for bf_id, fw_name in fw_files:
            lines.append(f"\t\t\t\t{bf_id} /* {fw_name} in Frameworks */,")
        lines.append("\t\t\t);")
        lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
        lines.append("\t\t};")
    lines.append("/* End PBXFrameworksBuildPhase section */")
    lines.append("")

    # PBXGroup section
    lines.append("/* Begin PBXGroup section */")
    for key in sorted(groups.keys()):
        grp = groups[key]
        comment = grp["name"] if key else "Main"
        lines.append(f"\t\t{grp['id']} /* {comment} */ = {{")
        lines.append("\t\t\tisa = PBXGroup;")
        lines.append("\t\t\tchildren = (")
        for sub_key in sorted(grp["children_groups"]):
            sub = groups[sub_key]
            lines.append(f"\t\t\t\t{sub['id']} /* {sub['name']} */,")
        for rel in sorted(grp["children_files"]):
            lines.append(f"\t\t\t\t{file_refs[rel]} /* {os.path.basename(rel)} */,")
        if key == "":
            lines.append(f"\t\t\t\t{ID_FRAMEWORKS_GROUP} /* Frameworks */,")
            lines.append(f"\t\t\t\t{ID_PRODUCTS_GROUP} /* Products */,")
        lines.append("\t\t\t);")
        if key != "":
            lines.append(f"\t\t\tpath = {q(grp['path'])};")
        lines.append('\t\t\tsourceTree = "<group>";')
        lines.append("\t\t};")

    lines.append(f"\t\t{ID_FRAMEWORKS_GROUP} /* Frameworks */ = {{")
    lines.append("\t\t\tisa = PBXGroup;")
    lines.append("\t\t\tchildren = (")
    lines.append(f"\t\t\t\t{ID_WC_FRAMEWORK} /* WatchConnectivity.framework */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = Frameworks;")
    lines.append('\t\t\tsourceTree = "<group>";')
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_PRODUCTS_GROUP} /* Products */ = {{")
    lines.append("\t\t\tisa = PBXGroup;")
    lines.append("\t\t\tchildren = (")
    lines.append(f"\t\t\t\t{ID_APP_PRODUCT} /* PawPulse.app */,")
    lines.append(f"\t\t\t\t{ID_WIDGET_PRODUCT} /* PawPulseWidgetsExtension.appex */,")
    lines.append(f"\t\t\t\t{ID_WATCH_PRODUCT} /* PawPulseWatch.app */,")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_PRODUCT} /* PawPulseWatchWidgetsExtension.appex */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = Products;")
    lines.append('\t\t\tsourceTree = "<group>";')
    lines.append("\t\t};")
    lines.append("/* End PBXGroup section */")
    lines.append("")

    # PBXNativeTarget section
    lines.append("/* Begin PBXNativeTarget section */")
    lines.append(f"\t\t{ID_APP_TARGET} /* PawPulse */ = {{")
    lines.append("\t\t\tisa = PBXNativeTarget;")
    lines.append(f'\t\t\tbuildConfigurationList = {ID_APP_CONFIG_LIST} /* Build configuration list for PBXNativeTarget "PawPulse" */;')
    lines.append("\t\t\tbuildPhases = (")
    lines.append(f"\t\t\t\t{ID_APP_SOURCES} /* Sources */,")
    lines.append(f"\t\t\t\t{ID_APP_FRAMEWORKS} /* Frameworks */,")
    lines.append(f"\t\t\t\t{ID_APP_RESOURCES} /* Resources */,")
    lines.append(f"\t\t\t\t{ID_APP_EMBED_EXT} /* Embed Foundation Extensions */,")
    lines.append(f"\t\t\t\t{ID_APP_EMBED_WATCH} /* Embed Watch Content */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tbuildRules = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tdependencies = (")
    lines.append(f"\t\t\t\t{ID_DEP_APP_WIDGET} /* PBXTargetDependency */,")
    lines.append(f"\t\t\t\t{ID_DEP_APP_WATCH} /* PBXTargetDependency */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = PawPulse;")
    lines.append("\t\t\tproductName = PawPulse;")
    lines.append(f"\t\t\tproductReference = {ID_APP_PRODUCT} /* PawPulse.app */;")
    lines.append('\t\t\tproductType = "com.apple.product-type.application";')
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_WIDGET_TARGET} /* PawPulseWidgetsExtension */ = {{")
    lines.append("\t\t\tisa = PBXNativeTarget;")
    lines.append(f'\t\t\tbuildConfigurationList = {ID_WIDGET_CONFIG_LIST} /* Build configuration list for PBXNativeTarget "PawPulseWidgetsExtension" */;')
    lines.append("\t\t\tbuildPhases = (")
    lines.append(f"\t\t\t\t{ID_WIDGET_SOURCES} /* Sources */,")
    lines.append(f"\t\t\t\t{ID_WIDGET_FRAMEWORKS} /* Frameworks */,")
    lines.append(f"\t\t\t\t{ID_WIDGET_RESOURCES} /* Resources */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tbuildRules = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tdependencies = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = PawPulseWidgetsExtension;")
    lines.append("\t\t\tproductName = PawPulseWidgetsExtension;")
    lines.append(f"\t\t\tproductReference = {ID_WIDGET_PRODUCT} /* PawPulseWidgetsExtension.appex */;")
    lines.append('\t\t\tproductType = "com.apple.product-type.app-extension";')
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_WATCH_TARGET} /* PawPulseWatch */ = {{")
    lines.append("\t\t\tisa = PBXNativeTarget;")
    lines.append(f'\t\t\tbuildConfigurationList = {ID_WATCH_CONFIG_LIST} /* Build configuration list for PBXNativeTarget "PawPulseWatch" */;')
    lines.append("\t\t\tbuildPhases = (")
    lines.append(f"\t\t\t\t{ID_WATCH_SOURCES} /* Sources */,")
    lines.append(f"\t\t\t\t{ID_WATCH_FRAMEWORKS} /* Frameworks */,")
    lines.append(f"\t\t\t\t{ID_WATCH_RESOURCES} /* Resources */,")
    lines.append(f"\t\t\t\t{ID_WATCH_EMBED_EXT} /* Embed Foundation Extensions */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tbuildRules = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tdependencies = (")
    lines.append(f"\t\t\t\t{ID_DEP_WATCH_WIDGET} /* PBXTargetDependency */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = PawPulseWatch;")
    lines.append("\t\t\tproductName = PawPulseWatch;")
    lines.append(f"\t\t\tproductReference = {ID_WATCH_PRODUCT} /* PawPulseWatch.app */;")
    lines.append('\t\t\tproductType = "com.apple.product-type.application";')
    lines.append("\t\t};")

    lines.append(f"\t\t{ID_WATCH_WIDGET_TARGET} /* PawPulseWatchWidgetsExtension */ = {{")
    lines.append("\t\t\tisa = PBXNativeTarget;")
    lines.append(f'\t\t\tbuildConfigurationList = {ID_WATCH_WIDGET_CONFIG_LIST} /* Build configuration list for PBXNativeTarget "PawPulseWatchWidgetsExtension" */;')
    lines.append("\t\t\tbuildPhases = (")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_SOURCES} /* Sources */,")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_FRAMEWORKS} /* Frameworks */,")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_RESOURCES} /* Resources */,")
    lines.append("\t\t\t);")
    lines.append("\t\t\tbuildRules = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tdependencies = (")
    lines.append("\t\t\t);")
    lines.append("\t\t\tname = PawPulseWatchWidgetsExtension;")
    lines.append("\t\t\tproductName = PawPulseWatchWidgetsExtension;")
    lines.append(f"\t\t\tproductReference = {ID_WATCH_WIDGET_PRODUCT} /* PawPulseWatchWidgetsExtension.appex */;")
    lines.append('\t\t\tproductType = "com.apple.product-type.app-extension";')
    lines.append("\t\t};")
    lines.append("/* End PBXNativeTarget section */")
    lines.append("")

    # PBXProject section
    lines.append("/* Begin PBXProject section */")
    lines.append(f"\t\t{ID_PROJECT} /* Project object */ = {{")
    lines.append("\t\t\tisa = PBXProject;")
    lines.append("\t\t\tattributes = {")
    lines.append("\t\t\t\tBuildIndependentTargetsInParallel = 1;")
    lines.append("\t\t\t\tLastSwiftUpdateCheck = 2720;")
    lines.append("\t\t\t\tLastUpgradeCheck = 2720;")
    lines.append("\t\t\t\tTargetAttributes = {")
    lines.append(f"\t\t\t\t\t{ID_APP_TARGET} = {{ CreatedOnToolsVersion = 27.2; }};")
    lines.append(f"\t\t\t\t\t{ID_WIDGET_TARGET} = {{ CreatedOnToolsVersion = 27.2; }};")
    lines.append(f"\t\t\t\t\t{ID_WATCH_TARGET} = {{ CreatedOnToolsVersion = 27.2; }};")
    lines.append(f"\t\t\t\t\t{ID_WATCH_WIDGET_TARGET} = {{ CreatedOnToolsVersion = 27.2; }};")
    lines.append("\t\t\t\t};")
    lines.append("\t\t\t};")
    lines.append(f'\t\t\tbuildConfigurationList = {ID_PROJ_CONFIG_LIST} /* Build configuration list for PBXProject "PawPulse" */;')
    lines.append('\t\t\tcompatibilityVersion = "Xcode 14.0";')
    lines.append("\t\t\tdevelopmentRegion = en;")
    lines.append("\t\t\thasScannedForEncodings = 0;")
    lines.append("\t\t\tknownRegions = (")
    lines.append("\t\t\t\ten,")
    lines.append("\t\t\t\ttr,")
    lines.append("\t\t\t\tBase,")
    lines.append("\t\t\t);")
    lines.append(f"\t\t\tmainGroup = {ID_MAIN_GROUP};")
    lines.append(f"\t\t\tproductRefGroup = {ID_PRODUCTS_GROUP} /* Products */;")
    lines.append('\t\t\tprojectDirPath = "";')
    lines.append('\t\t\tprojectRoot = "";')
    lines.append("\t\t\ttargets = (")
    lines.append(f"\t\t\t\t{ID_APP_TARGET} /* PawPulse */,")
    lines.append(f"\t\t\t\t{ID_WIDGET_TARGET} /* PawPulseWidgetsExtension */,")
    lines.append(f"\t\t\t\t{ID_WATCH_TARGET} /* PawPulseWatch */,")
    lines.append(f"\t\t\t\t{ID_WATCH_WIDGET_TARGET} /* PawPulseWatchWidgetsExtension */,")
    lines.append("\t\t\t);")
    lines.append("\t\t};")
    lines.append("/* End PBXProject section */")
    lines.append("")

    # PBXResourcesBuildPhase section
    lines.append("/* Begin PBXResourcesBuildPhase section */")
    for pid, res_list in [
        (ID_APP_RESOURCES, app_res_bf),
        (ID_WIDGET_RESOURCES, []),
        (ID_WATCH_RESOURCES, watch_res_bf),
        (ID_WATCH_WIDGET_RESOURCES, []),
    ]:
        lines.append(f"\t\t{pid} /* Resources */ = {{")
        lines.append("\t\t\tisa = PBXResourcesBuildPhase;")
        lines.append("\t\t\tbuildActionMask = 2147483647;")
        lines.append("\t\t\tfiles = (")
        for bf_id, rel in res_list:
            lines.append(f"\t\t\t\t{bf_id} /* {os.path.basename(rel)} in Resources */,")
        lines.append("\t\t\t);")
        lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
        lines.append("\t\t};")
    lines.append("/* End PBXResourcesBuildPhase section */")
    lines.append("")

    # PBXSourcesBuildPhase section
    lines.append("/* Begin PBXSourcesBuildPhase section */")
    for pid, src_list in [
        (ID_APP_SOURCES, app_source_bf),
        (ID_WIDGET_SOURCES, widget_source_bf),
        (ID_WATCH_SOURCES, watch_source_bf),
        (ID_WATCH_WIDGET_SOURCES, watch_widget_source_bf),
    ]:
        lines.append(f"\t\t{pid} /* Sources */ = {{")
        lines.append("\t\t\tisa = PBXSourcesBuildPhase;")
        lines.append("\t\t\tbuildActionMask = 2147483647;")
        lines.append("\t\t\tfiles = (")
        for bf_id, rel in src_list:
            lines.append(f"\t\t\t\t{bf_id} /* {os.path.basename(rel)} in Sources */,")
        lines.append("\t\t\t);")
        lines.append("\t\t\trunOnlyForDeploymentPostprocessing = 0;")
        lines.append("\t\t};")
    lines.append("/* End PBXSourcesBuildPhase section */")
    lines.append("")

    # PBXTargetDependency section
    lines.append("/* Begin PBXTargetDependency section */")
    for dep_id, target_id, target_name, proxy_id in [
        (ID_DEP_APP_WIDGET, ID_WIDGET_TARGET, "PawPulseWidgetsExtension", ID_PROXY_WIDGET),
        (ID_DEP_APP_WATCH, ID_WATCH_TARGET, "PawPulseWatch", ID_PROXY_WATCH),
        (ID_DEP_WATCH_WIDGET, ID_WATCH_WIDGET_TARGET, "PawPulseWatchWidgetsExtension", ID_PROXY_WATCH_WIDGET),
    ]:
        lines.append(f"\t\t{dep_id} /* PBXTargetDependency */ = {{")
        lines.append("\t\t\tisa = PBXTargetDependency;")
        lines.append(f"\t\t\ttarget = {target_id} /* {target_name} */;")
        lines.append(f"\t\t\ttargetProxy = {proxy_id} /* PBXContainerItemProxy */;")
        lines.append("\t\t};")
    lines.append("/* End PBXTargetDependency section */")
    lines.append("")

    # XCBuildConfiguration section
    def emit_config(cid: str, name: str, settings: dict[str, object]) -> None:
        lines.append(f"\t\t{cid} /* {name} */ = {{")
        lines.append("\t\t\tisa = XCBuildConfiguration;")
        lines.append("\t\t\tbuildSettings = {")
        for k in sorted(settings.keys()):
            v = settings[k]
            if isinstance(v, list):
                lines.append(f"\t\t\t\t{k} = (")
                for item in v:
                    lines.append(f"\t\t\t\t\t{q(str(item))},")
                lines.append("\t\t\t\t);")
            else:
                lines.append(f"\t\t\t\t{k} = {q(str(v))};")
        lines.append("\t\t\t};")
        lines.append(f"\t\t\tname = {name};")
        lines.append("\t\t};")

    proj_common = {
        "ALWAYS_SEARCH_USER_PATHS": "NO",
        "CLANG_ANALYZER_NONNULL": "YES",
        "CLANG_ENABLE_MODULES": "YES",
        "CLANG_ENABLE_OBJC_ARC": "YES",
        "CLANG_WARN_EMPTY_BODY": "YES",
        "COPY_PHASE_STRIP": "NO",
        "ENABLE_STRICT_OBJC_MSGSEND": "YES",
        "IPHONEOS_DEPLOYMENT_TARGET": "17.0",
        "MTL_FAST_MATH": "YES",
        "SWIFT_VERSION": "5.0",
        "WATCHOS_DEPLOYMENT_TARGET": "10.0",
    }
    proj_debug = dict(
        proj_common,
        **{
            "DEBUG_INFORMATION_FORMAT": "dwarf",
            "ENABLE_TESTABILITY": "YES",
            "GCC_OPTIMIZATION_LEVEL": "0",
            "MTL_ENABLE_DEBUG_INFO": "INCLUDE_SOURCE",
            "ONLY_ACTIVE_ARCH": "YES",
            "SWIFT_ACTIVE_COMPILATION_CONDITIONS": "DEBUG $(inherited)",
            "SWIFT_OPTIMIZATION_LEVEL": "-Onone",
        },
    )
    proj_release = dict(
        proj_common,
        **{
            "DEBUG_INFORMATION_FORMAT": "dwarf-with-dsym",
            "ENABLE_NS_ASSERTIONS": "NO",
            "SWIFT_COMPILATION_MODE": "wholemodule",
            "VALIDATE_PRODUCT": "YES",
        },
    )

    app_common = {
        "ASSETCATALOG_COMPILER_APPICON_NAME": "AppIcon",
        "ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME": "AccentColor",
        "CODE_SIGN_ENTITLEMENTS": "PawPulse/PawPulse.entitlements",
        "CODE_SIGN_STYLE": "Automatic",
        "CURRENT_PROJECT_VERSION": "1",
        "ENABLE_PREVIEWS": "YES",
        "GENERATE_INFOPLIST_FILE": "NO",
        "INFOPLIST_FILE": "PawPulse/Info.plist",
        "IPHONEOS_DEPLOYMENT_TARGET": "17.0",
        "LD_RUNPATH_SEARCH_PATHS": ["$(inherited)", "@executable_path/Frameworks"],
        "MARKETING_VERSION": "1.0.0",
        "PRODUCT_BUNDLE_IDENTIFIER": "com.pawpulse.app",
        "PRODUCT_NAME": "$(TARGET_NAME)",
        "SDKROOT": "iphoneos",
        "SUPPORTED_PLATFORMS": "iphoneos iphonesimulator",
        "SWIFT_EMIT_LOC_STRINGS": "YES",
        "SWIFT_VERSION": "5.0",
        "TARGETED_DEVICE_FAMILY": "1,2",
    }

    widget_common = {
        "APPLICATION_EXTENSION_API_ONLY": "YES",
        "CODE_SIGN_ENTITLEMENTS": "PawPulseWidgets/PawPulseWidgets.entitlements",
        "CODE_SIGN_STYLE": "Automatic",
        "CURRENT_PROJECT_VERSION": "1",
        "GENERATE_INFOPLIST_FILE": "NO",
        "INFOPLIST_FILE": "PawPulseWidgets/Info.plist",
        "IPHONEOS_DEPLOYMENT_TARGET": "17.0",
        "LD_RUNPATH_SEARCH_PATHS": [
            "$(inherited)",
            "@executable_path/Frameworks",
            "@executable_path/../../Frameworks",
        ],
        "MARKETING_VERSION": "1.0.0",
        "PRODUCT_BUNDLE_IDENTIFIER": "com.pawpulse.app.widgets",
        "PRODUCT_NAME": "$(TARGET_NAME)",
        "SDKROOT": "iphoneos",
        "SKIP_INSTALL": "YES",
        "SUPPORTED_PLATFORMS": "iphoneos iphonesimulator",
        "SWIFT_EMIT_LOC_STRINGS": "YES",
        "SWIFT_VERSION": "5.0",
        "TARGETED_DEVICE_FAMILY": "1,2",
    }

    watch_common = {
        "ASSETCATALOG_COMPILER_APPICON_NAME": "AppIcon",
        "ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME": "AccentColor",
        "CODE_SIGN_ENTITLEMENTS": "PawPulseWatch/PawPulseWatch.entitlements",
        "CODE_SIGN_STYLE": "Automatic",
        "CURRENT_PROJECT_VERSION": "1",
        "ENABLE_PREVIEWS": "YES",
        "GENERATE_INFOPLIST_FILE": "NO",
        "INFOPLIST_FILE": "PawPulseWatch/Info.plist",
        "LD_RUNPATH_SEARCH_PATHS": ["$(inherited)", "@executable_path/Frameworks"],
        "MARKETING_VERSION": "1.0.0",
        "PRODUCT_BUNDLE_IDENTIFIER": "com.pawpulse.app.watchkitapp",
        "PRODUCT_NAME": "$(TARGET_NAME)",
        "SDKROOT": "watchos",
        "SKIP_INSTALL": "YES",
        "SUPPORTED_PLATFORMS": "watchos watchsimulator",
        "SWIFT_EMIT_LOC_STRINGS": "YES",
        "SWIFT_VERSION": "5.0",
        "TARGETED_DEVICE_FAMILY": "4",
        "WATCHOS_DEPLOYMENT_TARGET": "10.0",
    }

    watch_widget_common = {
        "APPLICATION_EXTENSION_API_ONLY": "YES",
        "CODE_SIGN_ENTITLEMENTS": "PawPulseWatch/WatchWidgets/PawPulseWatchWidgets.entitlements",
        "CODE_SIGN_STYLE": "Automatic",
        "CURRENT_PROJECT_VERSION": "1",
        "GENERATE_INFOPLIST_FILE": "NO",
        "INFOPLIST_FILE": "PawPulseWatch/WatchWidgets/Info.plist",
        "LD_RUNPATH_SEARCH_PATHS": [
            "$(inherited)",
            "@executable_path/Frameworks",
            "@executable_path/../../Frameworks",
        ],
        "MARKETING_VERSION": "1.0.0",
        "PRODUCT_BUNDLE_IDENTIFIER": "com.pawpulse.app.watchkitapp.widgets",
        "PRODUCT_NAME": "$(TARGET_NAME)",
        "SDKROOT": "watchos",
        "SKIP_INSTALL": "YES",
        "SUPPORTED_PLATFORMS": "watchos watchsimulator",
        "SWIFT_EMIT_LOC_STRINGS": "YES",
        "SWIFT_VERSION": "5.0",
        "TARGETED_DEVICE_FAMILY": "4",
        "WATCHOS_DEPLOYMENT_TARGET": "10.0",
    }

    lines.append("/* Begin XCBuildConfiguration section */")
    emit_config(ID_PROJ_DEBUG, "Debug", proj_debug)
    emit_config(ID_PROJ_RELEASE, "Release", proj_release)
    emit_config(ID_APP_DEBUG, "Debug", app_common)
    emit_config(ID_APP_RELEASE, "Release", app_common)
    emit_config(ID_WIDGET_DEBUG, "Debug", widget_common)
    emit_config(ID_WIDGET_RELEASE, "Release", widget_common)
    emit_config(ID_WATCH_DEBUG, "Debug", watch_common)
    emit_config(ID_WATCH_RELEASE, "Release", watch_common)
    emit_config(ID_WATCH_WIDGET_DEBUG, "Debug", watch_widget_common)
    emit_config(ID_WATCH_WIDGET_RELEASE, "Release", watch_widget_common)
    lines.append("/* End XCBuildConfiguration section */")
    lines.append("")

    # XCConfigurationList section
    def emit_config_list(list_id: str, comment: str, debug_id: str, release_id: str) -> None:
        lines.append(f"\t\t{list_id} /* {comment} */ = {{")
        lines.append("\t\t\tisa = XCConfigurationList;")
        lines.append("\t\t\tbuildConfigurations = (")
        lines.append(f"\t\t\t\t{debug_id} /* Debug */,")
        lines.append(f"\t\t\t\t{release_id} /* Release */,")
        lines.append("\t\t\t);")
        lines.append("\t\t\tdefaultConfigurationIsVisible = 0;")
        lines.append("\t\t\tdefaultConfigurationName = Release;")
        lines.append("\t\t};")

    lines.append("/* Begin XCConfigurationList section */")
    emit_config_list(ID_PROJ_CONFIG_LIST, 'Build configuration list for PBXProject "PawPulse"', ID_PROJ_DEBUG, ID_PROJ_RELEASE)
    emit_config_list(ID_APP_CONFIG_LIST, 'Build configuration list for PBXNativeTarget "PawPulse"', ID_APP_DEBUG, ID_APP_RELEASE)
    emit_config_list(ID_WIDGET_CONFIG_LIST, 'Build configuration list for PBXNativeTarget "PawPulseWidgetsExtension"', ID_WIDGET_DEBUG, ID_WIDGET_RELEASE)
    emit_config_list(ID_WATCH_CONFIG_LIST, 'Build configuration list for PBXNativeTarget "PawPulseWatch"', ID_WATCH_DEBUG, ID_WATCH_RELEASE)
    emit_config_list(ID_WATCH_WIDGET_CONFIG_LIST, 'Build configuration list for PBXNativeTarget "PawPulseWatchWidgetsExtension"', ID_WATCH_WIDGET_DEBUG, ID_WATCH_WIDGET_RELEASE)
    lines.append("/* End XCConfigurationList section */")
    lines.append("")

    lines.append("\t};")
    lines.append(f"\trootObject = {ID_PROJECT} /* Project object */;")
    lines.append("}")
    lines.append("")

    PROJ_DIR.mkdir(parents=True, exist_ok=True)
    SCHEMES_DIR.mkdir(parents=True, exist_ok=True)

    pbxproj_path = PROJ_DIR / "project.pbxproj"
    pbxproj_path.write_text("\n".join(lines), encoding="utf-8")

    # Shared xcscheme 1: PawPulse (iOS App — implicitly builds & embeds Widgets + PawPulseWatch)
    ios_scheme_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "2720"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{ID_WIDGET_TARGET}"
               BuildableName = "PawPulseWidgetsExtension.appex"
               BlueprintName = "PawPulseWidgetsExtension"
               ReferencedContainer = "container:PawPulse.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{ID_APP_TARGET}"
               BuildableName = "PawPulse.app"
               BlueprintName = "PawPulse"
               ReferencedContainer = "container:PawPulse.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES">
      <Testables>
      </Testables>
   </TestAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      debugServiceExtension = "internal"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{ID_APP_TARGET}"
            BuildableName = "PawPulse.app"
            BlueprintName = "PawPulse"
            ReferencedContainer = "container:PawPulse.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
      <StoreKitConfigurationFileReference
         identifier = "../../PawPulse/PawPulse.storekit">
      </StoreKitConfigurationFileReference>
   </LaunchAction>
   <ProfileAction
      buildConfiguration = "Release"
      shouldUseLaunchSchemeArgsEnv = "YES"
      savedToolIdentifier = ""
      useCustomWorkingDirectory = "NO"
      debugDocumentVersioning = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{ID_APP_TARGET}"
            BuildableName = "PawPulse.app"
            BlueprintName = "PawPulse"
            ReferencedContainer = "container:PawPulse.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </ProfileAction>
   <AnalyzeAction
      buildConfiguration = "Debug">
   </AnalyzeAction>
   <ArchiveAction
      buildConfiguration = "Release"
      revealArchiveInOrganizer = "YES">
   </ArchiveAction>
</Scheme>
"""
    (SCHEMES_DIR / "PawPulse.xcscheme").write_text(ios_scheme_xml, encoding="utf-8")

    # Shared xcscheme 2: PawPulseWatch (watchOS Companion App + Smart Stack Complications)
    watch_scheme_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "2720"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{ID_WATCH_WIDGET_TARGET}"
               BuildableName = "PawPulseWatchWidgetsExtension.appex"
               BlueprintName = "PawPulseWatchWidgetsExtension"
               ReferencedContainer = "container:PawPulse.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{ID_WATCH_TARGET}"
               BuildableName = "PawPulseWatch.app"
               BlueprintName = "PawPulseWatch"
               ReferencedContainer = "container:PawPulse.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES">
      <Testables>
      </Testables>
   </TestAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      debugServiceExtension = "internal"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{ID_WATCH_TARGET}"
            BuildableName = "PawPulseWatch.app"
            BlueprintName = "PawPulseWatch"
            ReferencedContainer = "container:PawPulse.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </LaunchAction>
   <ProfileAction
      buildConfiguration = "Release"
      shouldUseLaunchSchemeArgsEnv = "YES"
      savedToolIdentifier = ""
      useCustomWorkingDirectory = "NO"
      debugDocumentVersioning = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{ID_WATCH_TARGET}"
            BuildableName = "PawPulseWatch.app"
            BlueprintName = "PawPulseWatch"
            ReferencedContainer = "container:PawPulse.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </ProfileAction>
   <AnalyzeAction
      buildConfiguration = "Debug">
   </AnalyzeAction>
   <ArchiveAction
      buildConfiguration = "Release"
      revealArchiveInOrganizer = "YES">
   </ArchiveAction>
</Scheme>
"""
    (SCHEMES_DIR / "PawPulseWatch.xcscheme").write_text(watch_scheme_xml, encoding="utf-8")

    print(f"Generated {pbxproj_path}")
    print(f"  PawPulse target sources: {len(app_source_files)}")
    print(f"  PawPulseWidgetsExtension target sources: {len(widget_source_files)}")
    print(f"  PawPulseWatch target sources: {len(watch_source_files)}")
    print(f"  PawPulseWatchWidgetsExtension target sources: {len(watch_widget_source_files)}")


if __name__ == "__main__":
    main()
