import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http, parseAbi } from 'viem';
import { robinhoodChain, robinhoodTestnet } from '@/lib/chains';
import { CONFIGURED_CHAIN_ID, NFT_CONTRACT_ADDRESS } from '@/lib/config';

const ERC721_META_ABI = parseAbi([
  'function tokenURI(uint256 tokenId) view returns (string)',
]);

function resolveIpfs(url: string): string {
  if (url.startsWith('ipfs://')) {
    return `https://ipfs.io/ipfs/${url.slice('ipfs://'.length)}`;
  }
  return url;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTokenId = searchParams.get('tokenId');
  const tokenId = Number(rawTokenId);

  if (!rawTokenId || Number.isNaN(tokenId) || tokenId < 0) {
    return NextResponse.json({ error: 'Invalid tokenId' }, { status: 400 });
  }

  try {
    const chain = CONFIGURED_CHAIN_ID === 46630 ? robinhoodTestnet : robinhoodChain;
    const client = createPublicClient({
      chain,
      transport: http(process.env.RPC_URL || undefined),
    });

    const tokenUri = await client.readContract({
      address: NFT_CONTRACT_ADDRESS,
      abi: ERC721_META_ABI,
      functionName: 'tokenURI',
      args: [BigInt(tokenId)],
    });

    if (!tokenUri) {
      return NextResponse.json({ imageUrl: null });
    }

    let metadata: { name?: string; image?: string; attributes?: unknown[] } | null =
      null;

    if (tokenUri.startsWith('data:application/json;base64,')) {
      const b64 = tokenUri.slice('data:application/json;base64,'.length);
      metadata = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    } else if (tokenUri.startsWith('data:application/json,')) {
      metadata = JSON.parse(
        decodeURIComponent(tokenUri.slice('data:application/json,'.length))
      );
    } else {
      const res = await fetch(resolveIpfs(tokenUri), {
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        metadata = await res.json();
      }
    }

    const imageUrl = metadata?.image ? resolveIpfs(metadata.image) : null;

    return NextResponse.json({
      tokenId,
      name: metadata?.name || `NEVERFLIPPED #${tokenId}`,
      imageUrl,
      attributes: metadata?.attributes || [],
    });
  } catch (err) {
    return NextResponse.json(
      {
        tokenId,
        imageUrl: null,
        error: err instanceof Error ? err.message : 'Failed to fetch tokenURI',
      },
      { status: 200 }
    );
  }
}
