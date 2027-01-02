import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { remarkHeadingId } from 'remark-custom-heading-id';
import starlightBlog from 'starlight-blog';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';

export default defineConfig({
  integrations: [
    starlight({
      components: {
        Footer: './src/components/Footer.astro',
        Head: './src/components/Head.astro',
      },
      customCss: ['./src/styles.css'],
      favicon: '/favicon.png',
      logo: {
        src: './src/assets/favicon.png',
      },
      plugins: [
        starlightBlog({
          authors: {
            joshuakgoldberg: {
              name: 'Josh Goldberg',
              picture: '/josh.webp',
              title: 'Creator & Maintainer',
              url: 'https://joshuakgoldberg.com',
            },
          },
        }),
        starlightLinksValidator(),
        starlightSidebarTopics(
          [
            {
              label: 'About',
              link: '/about',
              icon: 'open-book',
              items: [
                { label: 'About Bingo', link: 'about' },
                { label: 'CLI', link: 'cli' },
                { label: 'Configuration', link: 'configuration' },
                { label: 'Execution', link: 'execution' },
                {
                  label: 'FAQs',
                  items: [
                    { label: 'General FAQs', link: 'faqs' },
                    { label: 'Project Comparisons', link: 'faqs/project-comparisons' },
                  ],
                },
                {
                  label: 'Getting Involved',
                  collapsed: true,
                  items: [
                    { label: 'Code of Conduct', link: 'getting-involved/code-of-conduct' },
                    { label: 'Contributing', link: 'getting-involved/contributing' },
                    { label: 'Development', link: 'getting-involved/development' },
                  ],
                },
              ],
            },
            {
              label: 'Building Templates',
              link: '/build/about',
              icon: 'pen',
              items: [
                { label: 'About', link: 'build/about' },
                { label: 'CLI', link: 'build/cli' },
                {
                  label: 'Concepts',
                  items: [
                    { label: 'Creations', link: 'build/concepts/creations' },
                    { label: 'Modes', link: 'build/concepts/modes' },
                    { label: 'Templates', link: 'build/concepts/templates' },
                  ],
                },
                {
                  label: 'Details',
                  items: [
                    { label: 'Contexts', link: 'build/details/contexts' },
                    { label: 'Inputs', link: 'build/details/inputs' },
                    { label: 'Merging', link: 'build/details/merging' },
                  ],
                },
                {
                  label: 'APIs',
                  items: [
                    {
                      label: 'createInput',
                      link: 'build/apis/create-input',
                    },
                    {
                      label: 'createTemplate',
                      link: 'build/apis/create-template',
                    },
                    {
                      label: 'prepareOptions',
                      link: 'build/apis/prepare-options',
                    },
                    {
                      label: 'produceTemplate',
                      link: 'build/apis/produce-template',
                    },
                    {
                      label: 'resolveOptions',
                      link: 'build/apis/resolve-options',
                    },
                    {
                      label: 'runCreation',
                      link: 'build/apis/run-creation',
                    },
                    {
                      label: 'runInput',
                      link: 'build/apis/run-input',
                    },
                    {
                      label: 'runTemplate',
                      link: 'build/apis/run-template',
                    },
                    {
                      label: 'runTemplateCli',
                      link: 'build/apis/run-template-cli',
                    },
                  ],
                },
                {
                  label: 'Packages',
                  items: [
                    { label: 'bingo', link: 'build/packages/bingo' },
                    { label: 'bingo-fs', link: 'build/packages/bingo-fs' },
                    {
                      label: 'bingo-requests',
                      link: 'build/packages/bingo-requests',
                    },
                    {
                      label: 'bingo-systems',
                      link: 'build/packages/bingo-systems',
                    },
                    {
                      label: 'bingo-testers',
                      link: 'build/packages/bingo-testers',
                    },
                  ],
                },
                { label: 'FAQs', link: 'build/faqs' },
              ],
            },
            {
              label: 'Templating Engines',
              link: '/engines/about',
              icon: 'setting',
              items: [
                { label: 'About', link: 'engines/about' },
                {
                  label: 'Handlebars',
                  collapsed: true,
                  items: [
                    { label: 'About', link: 'engines/handlebars/about' },
                    {
                      label: 'handlebars',
                      link: 'engines/handlebars/handlebars',
                    },
                    {
                      label: 'loadHandlebars',
                      link: 'engines/handlebars/load-handlebars',
                    },
                  ],
                },
                {
                  label: 'Stratum',
                  collapsed: true,
                  items: [
                    { label: 'About', link: 'engines/stratum/about' },
                    {
                      items: [
                        {
                          label: 'Bases',
                          link: 'engines/stratum/concepts/bases',
                        },
                        {
                          label: 'Blocks',
                          link: 'engines/stratum/concepts/blocks',
                        },
                        {
                          label: 'Presets',
                          link: 'engines/stratum/concepts/presets',
                        },
                        {
                          label: 'Templates',
                          link: 'engines/stratum/concepts/templates',
                        },
                      ],
                      label: 'Concepts',
                    },
                    {
                      items: [
                        {
                          label: 'Block Creations',
                          link: 'engines/stratum/details/block-creations',
                        },
                        {
                          label: 'Configurations',
                          link: 'engines/stratum/details/configurations',
                        },
                        {
                          label: 'Contexts',
                          link: 'engines/stratum/details/contexts',
                        },
                        {
                          label: 'Execution',
                          link: 'engines/stratum/details/execution',
                        },
                      ],
                      label: 'Details',
                    },
                    {
                      items: [
                        {
                          label: 'createBase',
                          link: 'engines/stratum/apis/create-base',
                        },
                        {
                          label: 'Producers',
                          link: 'engines/stratum/apis/producers',
                        },
                        {
                          label: 'Runners',
                          link: 'engines/stratum/apis/runners',
                        },
                      ],
                      label: 'APIs',
                    },
                    {
                      items: [
                        {
                          label: 'bingo-stratum',
                          link: 'engines/stratum/packages/bingo-stratum',
                        },
                        {
                          label: 'bingo-stratum-testers',
                          link: 'engines/stratum/packages/bingo-stratum-testers',
                        },
                      ],
                      label: 'Packages',
                    },
                    { label: 'FAQs', link: 'engines/stratum/faqs' },
                  ],
                },
              ],
            },
          ],
          {
            exclude: ['/blog', '/blog/**/*'],
          },
        ),
      ],
      social: [
        {
          href: 'https://github.com/bingo-js/bingo',
          icon: 'github',
          label: 'GitHub',
        },
      ],
      tableOfContents: {
        maxHeadingLevel: 4,
      },
      title: 'Bingo',
    }),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkHeadingId],
    }),
  },
  server: {
    port: 3003,
  },
  site: 'https://create.bingo',
});
