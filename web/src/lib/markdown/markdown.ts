
import { visit } from 'unist-util-visit';
import * as unified from 'unified';
import type * as mdast from 'mdast';
import type * as hast from 'hast';
import remarkGfm from 'remark-gfm';
import * as _ from 'lodash-es';
// Needed for typesscript support
import type * as __ from 'remark-directive'
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkDirective from 'remark-directive';
import remarkFrontmatter from 'remark-frontmatter';
import { matter } from 'vfile-matter';


import { getIconUrl } from './icons';

import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import rehypeShikiFromHighlighter from '@shikijs/rehype/core';
import { bundledLanguages, createHighlighter, type BundledLanguage, type Highlighter } from 'shiki/bundle/full';
import { type Nullish } from '../utils';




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

        for (const node of nodes) {
            if (node.lang == null) continue
            await loadHighlighterLang(node.lang)
        }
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
            let stripped = _.trim(firstNode.value.slice(full.length), "\n")
            firstNode.value = stripped

            // Trim the paragraph of newlines and whitespaces
            firstParagraph.children = _.dropWhile(firstParagraph.children, x => {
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


export const remarkHeading: unified.Plugin<any, mdast.Root> = () => {

    return (tree) => {
        visit(tree, "heading", (node) => {
            const text_content = node.children.reduce((a, b) => a + (b.type == "text" ? b.value : ''), "")
            const slugified = _.kebabCase(text_content)
            node.data = {

                hProperties: {
                    id: "h_" + slugified,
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

export const readLangData: unified.Plugin<any, hast.Root> = () => {

    return (tree) => {
        visit(tree, "element", (node, _, parent) => {

            if (parent?.type !== "element") return;


            let data = parent.data ?? {}

            if (node.tagName === "code") {
                data.lang = node.properties["data-lang"] as Nullish<string>
            }



            parent.data = data


        })
    }
}
export const writeCustomAttrs: unified.Plugin<any, hast.Root> = () => {

    return (tree) => {
        visit(tree, "element", (node) => {
            if (node.tagName == "pre") {
                console.log(node.data?.lang, 'w')
                node.data = {
                    meta: "lang=" + node.data?.lang
                }
                node.properties["data-lang"] = node.data?.lang || undefined
            }
        })
    }
}

export async function render_hast(content: string) {

    if (highlighter == null) {
        highlighter = await createHighlighter({
            themes: ["github-dark"],
            langs: [],
            engine: createOnigurumaEngine(() => import('shiki/wasm'))
        })
    }



    const processor = unified.unified()
        .use(remarkParse)
        .use(remarkFrontmatter, ['yaml', 'toml'])
        .use(remarkExtractFrontmatter)
        .use(remarkHeading)
        .use(remarkAnchorHeading)
        .use(remarkCodeblock)
        .use(remarkAlerts)
        .use(remarkGfm, {
            singleTilde: true,

        })
        .use(remarkDirective)
        .use(remarkIconDirective)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(readLangData)
        .use(writeCustomAttrs)
        .use(rehypeShikiFromHighlighter, highlighter, {
            theme: "github-dark",
            addLanguageClass: true,
            // parseMetaString: (s, node, tree) => {
            //     return null
            // }
        })
    return await processor.run(processor.parse(content));
}
