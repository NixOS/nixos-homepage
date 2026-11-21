import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { Renderer } from '@takumi-rs/core';
import { prepareImages } from '@takumi-rs/helpers';
import { fromJsx } from '@takumi-rs/helpers/jsx';
import { createElement as h } from 'react';
import fs from 'node:fs';
import path from 'node:path';

import nixosLogoSvg from '@nixos/branding/artifacts/internal/nixos-logo-white-flat-white-regular-vertical-none.svg?raw';

const nixosLogo = `data:image/svg+xml;base64,${Buffer.from(nixosLogoSvg).toString('base64')}`;

type Sponsor = { src: string; alt: string };

const slug = (alt: string) =>
  alt
    .replace(/\s+logo$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const getStaticPaths = (async () => {
  const info = await getEntry('sponsors', 'info');
  return ((info?.data.items ?? []) as Sponsor[]).map((item) => ({
    params: { id: slug(item.alt) },
    props: { item },
  }));
}) satisfies GetStaticPaths;

const font = fs.readFileSync('public/fonts/route159/Route159-Bold.woff');
const renderer = new Renderer();

export const GET: APIRoute = async ({ props }) => {
  const { src } = props.item as Sponsor;
  const type = path.extname(src) === '.svg' ? 'image/svg+xml' : 'image/png';
  const data = fs.readFileSync(path.join('public', src)).toString('base64');

  const { node, css } = await fromJsx(
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'row',
          width: '100%',
          height: '100%',
          backgroundColor: '#fff',
          borderRadius: 40,
          overflow: 'hidden',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 32,
          },
        },
        h('img', {
          src: `data:${type};base64,${data}`,
          style: { width: '100%', height: '100%', objectFit: 'contain' },
        }),
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            width: 150,
            clipPath: 'polygon(60px 0, 100% 0, 100% 100%, 0 100%)',
            backgroundColor: '#28395f',
            fontSize: 36,
            fontWeight: 900,
            marginRight: -60,
          },
        },
        h('span', {
          style: {
            color: '#fff',
            transform: 'rotate(-76deg)',
          }
        }, 'SUPPORTS'),
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            width: 360,
            clipPath: 'polygon(60px 0, 100% 0, 100% 100%, 0 100%)',
            backgroundColor: '#4d6fb7',
            color: '#fff',
            fontSize: 36,
            fontWeight: 900,
          },
        },
        h('img', {
          src: nixosLogo,
          style: { height: 175, objectFit: 'contain' },
        }),
      ),
    ),
  );
  const buffer = await renderer.render(node, {
    width: 1200,
    height: 240,
    format: 'png',
    fonts: [font],
    css,
    images: await prepareImages({ node }),
  });

  return new Response(new Uint8Array(buffer), {
    headers: { 'Content-Type': 'image/png' },
  });
};
