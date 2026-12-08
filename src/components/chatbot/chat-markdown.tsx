"use client";

import React from "react";

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function ChatMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    const Tag = listOrdered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${keyBase}`}
        className={
          listOrdered
            ? "my-1.5 list-decimal space-y-1 pl-4 text-xs leading-relaxed"
            : "my-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed"
        }
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trimEnd();
    const bulletMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    const numMatch = line.match(/^\s*\d+\.\s+(.+)$/);

    if (bulletMatch) {
      if (listItems.length > 0 && listOrdered) flushList(index);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    if (numMatch) {
      if (listItems.length > 0 && !listOrdered) flushList(index);
      listOrdered = true;
      listItems.push(numMatch[1]);
      return;
    }

    flushList(index);

    if (!line.trim()) {
      blocks.push(<div key={`gap-${index}`} className="h-1.5" />);
      return;
    }

    if (line.startsWith("### ") || line.startsWith("## ") || line.startsWith("# ")) {
      const heading = line.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <p key={`h-${index}`} className="mt-1.5 mb-0.5 text-xs font-bold text-foreground">
          {renderInlineFormatting(heading)}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="text-xs leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className="space-y-0.5 break-words">{blocks}</div>;
}
