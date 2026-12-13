
import { visit } from 'unist-util-visit';
import * as unified from 'unified';
import type * as mdast from 'mdast';
import type * as hast from 'hast';
import remarkGfm from 'remark-gfm';
// Needed for typesscript support
import type * as __ from 'remark-directive'
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkDirective from 'remark-directive';
import remarkFrontmatter from 'remark-frontmatter';
import { matter } from 'vfile-matter';


import { getIconUrl, waitIconsLoad } from './icons';

import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import rehypeShikiFromHighlighter from '@shikijs/rehype/core';
import { bundledLanguages, createHighlighter, type BundledLanguage, type Highlighter } from 'shiki/bundle/full';
import { type Nullish } from '../utils';
import rehypeRaw from 'rehype-raw';
import { dropWhile, kebabCase, trim, trimStart } from 'lodash-es';




export const remarkIconDirective: unified.Plugin<any, mdast.Root> = () => {
    return (tree) => {
        visit(tree, (node) => {
            if (
                node.type === 'textDirective' &&
                node.name === 'icon'
            ) {
                // const icon_name = node.children[0].data
                const get_text = (a?: mdast.PhrasingContent) => {
                    if (a === undefined) return ''
                    if (a.type === "text") return a.value
                    if (a.type === "textDirective") return ":" + a.name
                }
                const value = node.children.map(get_text).reduce((a, b) => (a ?? '') + (b ?? ''), '')
                if (!value && value !== "false") return
                const icon_image = getIconUrl(value)
                node.children = [
                    {
                        type: 'html',
                        value: `<span class="icon remark-icon-directive"><image src="${icon_image}"></span>`
                    },
                ]
            }
        })
    }
}


export const remarkExtractFrontmatter: unified.Plugin<void[], mdast.Root> = () => {
    return (_tree, file) => {
        matter(file, { strip: true })
    }
}


let highlighter = null as null | Highlighter

async function loadHighlighterLang(lang: string) {
    if (!highlighter)
        return
    if (highlighter?.getLoadedLanguages().includes(lang)) {
        return
    }
    if (!Object.keys(bundledLanguages).includes(lang)) {
        return
    }
    let blang = lang as BundledLanguage
    console.log("Dynamically loading langguage:", lang)
    await highlighter?.loadLanguage(blang)
}

export const remarkCodeblock: unified.Plugin<void[], mdast.Root> = () => {
    return async (tree, file) => {
        const nodes: mdast.Code[] = []
        visit(tree, "code", (node) => {
            nodes.push(node)
            node.data = {
                hProperties: {
                    "data-lang": node.lang
                },
            }
        })

        const load_langs = []
        for (const node of nodes) {
            if (node.lang == null) continue
            load_langs.push(loadHighlighterLang(node.lang))
        }
        await Promise.all(load_langs)
    }
}

const alertRegex = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;
export const remarkAlerts: unified.Plugin<any, mdast.Root> = () => {
    return (tree) => {
        visit(tree, "blockquote", (node) => {
            // Check the first line for alerts.
            const firstParagraph = node.children.find(x => x.type == "paragraph");
            if (!firstParagraph) return
            const firstNode = firstParagraph?.children[0]
            const match = firstNode?.type == 'text' && firstNode.value.match(alertRegex);
            if (!match) return

            let [full, inner] = match
            let variant = inner.toLowerCase()
            let stripped = trim(firstNode.value.slice(full.length), "\n")
            firstNode.value = stripped

            // Trim the paragraph of newlines and whitespaces
            firstParagraph.children = dropWhile(firstParagraph.children, x => {
                if (x.type == "break") return true
                if (x.type == "text" && x.value.length == 0) return true
                return false
            })

            node.children = [
                {
                    type: "html",
                    value: `<p class="md-alert alert-${variant}">${variant}</p>`
                },
                ...node.children
            ]

        })
    }
}


export type HeadingMeta = {
    id: string,
    text: string
    level: number
}
export const remarkHeading: unified.Plugin<any, mdast.Root> = (output_headings: HeadingMeta[]) => {

    return (tree) => {
        visit(tree, "heading", (node) => {
            const text_content = node.children.reduce((a, b) => a + (b.type == "text" ? b.value : ''), "")

            if (text_content == "") return

            const slugified = kebabCase(text_content)
            const id = "h_" + slugified
            output_headings.push({
                id,
                text: text_content,
                level: node.depth
            })
            node.data = {

                hProperties: {
                    id,
                    className: ["md-heading"]
                }

            }

        })
    }
}

export const remarkAnchorHeading: unified.Plugin<any, mdast.Root> = () => {

    return (tree) => {
        visit(tree, "link", (node) => {
            if (!node.url.startsWith("#")) return
            node.url = "#h_" + node.url.slice(1)
        })
    }
}



declare module 'hast' {
    interface Data {
        lang?: Nullish<string>
    }
}

export const parseLangData: unified.Plugin<any, hast.Root> = () => {
    return (tree) => {
        visit(tree, "element", (node, _idx, parent) => {



            if (node.tagName === "code" && parent?.type == "element") {
                let _c = (node.properties['class'] ?? []) as string[] | string
                let class_arr = Array.isArray(_c) ? _c : _c.split(" ")
                let lang_cls = class_arr.find(x => x.startsWith("language-"))
                let lang = trimStart(lang_cls, "language-")
                parent.data = {
                    ...parent.data,
                    lang
                }

            }


        })
    }
}

export async function render_hast(content: string) {
    await waitIconsLoad()
    if (highlighter == null) {
        highlighter = await createHighlighter({
            themes: ["github-dark"],
            langs: [],
            engine: createOnigurumaEngine(() => import('shiki/wasm'))
        })
    }

    const headings: HeadingMeta[] = []

    const processor = unified.unified()
        .use(remarkParse)
        .use(remarkFrontmatter, ['yaml', 'toml'])
        .use(remarkExtractFrontmatter)
        .use(remarkHeading, headings)
        .use(remarkAnchorHeading)
        .use(remarkCodeblock)
        .use(remarkAlerts)
        .use(remarkGfm, {
            singleTilde: true,

        })
        .use(remarkDirective)
        .use(remarkIconDirective)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeRaw)
        .use(rehypeShikiFromHighlighter, highlighter, {
            theme: "github-dark",
            addLanguageClass: true
        })
        .use(parseLangData)
    return {
        hast: await processor.run(processor.parse(content)),
        headings
    };
}
