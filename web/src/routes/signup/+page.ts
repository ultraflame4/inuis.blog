import type { PageLoadEvent, PageLoad, PageParentData } from "./$types";

export const load: PageLoad = async (ev: PageLoadEvent) => {
    const parent_data = await ev.parent()
    const invite_code = ev.url.searchParams.get('invite')
    return {
        ...parent_data,
        invite_code: invite_code || undefined
    }
};