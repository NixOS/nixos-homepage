import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { Renderer } from '@takumi-rs/core';
import { prepareImages } from '@takumi-rs/helpers';
import { fromJsx } from '@takumi-rs/helpers/jsx';
import { createElement as h } from 'react';
import fs from 'node:fs';

import nixosLogoSvg from '@nixos/branding/artifacts/internal/nixos-logo-white-flat-white-regular-vertical-none.svg?raw';

type Sponsor = { src: string; alt: string };

const dataUri = (type: string, data: string | Buffer) =>
  `data:${type};base64,${Buffer.from(data).toString('base64')}`;

const nixosLogo = dataUri('image/svg+xml', nixosLogoSvg);
const font = fs.readFileSync('public/fonts/route159/Route159-Bold.woff');
const renderer = new Renderer();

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

const panel = (style: object, ...children: unknown[]) =>
  h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        clipPath: 'polygon(60px 0, 100% 0, 100% 100%, 0 100%)',
        ...style,
      },
    },
    ...(children as []),
  );

export const GET: APIRoute = async ({ props }) => {
  const { src } = props.item as Sponsor;
  const type = src.endsWith('.svg') ? 'image/svg+xml' : 'image/png';

  const { node } = await fromJsx(
    h(
      'div',
      {
        style: {
          display: 'flex',
          width: '100%',
          height: '100%',
          backgroundColor: '#fff',
          // rounded badge; the area outside the radius stays transparent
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
          src: dataUri(type, fs.readFileSync(`public${src}`)),
          style: { width: '100%', height: '100%', objectFit: 'contain' },
        }),
      ),
      panel(
        {
          width: 150,
          marginRight: -60,
          backgroundColor: '#28395f',
          fontSize: 36,
          fontWeight: 900,
          color: '#fff',
        },
        h('span', { style: { transform: 'rotate(-76deg)' } }, 'SUPPORTS'),
      ),
      panel(
        { width: 360, backgroundColor: '#4d6fb7' },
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
    images: await prepareImages({ node }),
  });

  return new Response(new Uint8Array(buffer), {
    headers: { 'Content-Type': 'image/png' },
  });
};
