import { addCollection, getIcon } from "@iconify/svelte";



export async function load_icons() {
    console.time("load icons")
    // any is used here to silence type hints
    const promises = [
        import("@iconify-json/logos").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/lucide").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/material-symbols").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/mdi").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/devicon").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/simple-icons").then(({ icons }: any) => addCollection(icons)),
        import("@iconify-json/vscode-icons").then(({ icons }: any) => addCollection(icons))
    ]
    console.timeLog("load icons")
    await Promise.all(promises)
}
let _load_icons: any = null

/// Wait for icons to load. If already loaded, this should resolve immediately.
export async function waitIconsLoad() {
    if (_load_icons == null) {
        _load_icons = load_icons()
        await _load_icons
        return
    }
    await _load_icons
}

export function iconToSVG(name: string): string | null {
    const icon = getIcon(name);
    if (!icon) {
        console.error("Missing icon:", name, "is icon set installed?")
        return null;
    }
    const w = icon.width || 16;
    const h = icon.height || 16;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`;
}

export function getIconUrl(name: string): string {
    const svg = iconToSVG(name);
    if (!svg) return "missing icon: " + name
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
