interface Entity {
  entity: string;
  label: string;
  start?: number;
  end?: number;
}

interface EntityHighlightProps {
  text: string;
  entities: Entity[];
}

export const EntityHighlight = ({ text, entities }: EntityHighlightProps) => {
  if (!entities || entities.length === 0) {
    return <p className="text-foreground leading-relaxed">{text}</p>;
  }

  // Find all entity occurrences in the text
  const highlights: Array<{ start: number; end: number; label: string }> = [];
  
  entities.forEach((entity) => {
    let searchPos = 0;
    while (searchPos < text.length) {
      const index = text.toLowerCase().indexOf(entity.entity.toLowerCase(), searchPos);
      if (index === -1) break;
      
      highlights.push({
        start: index,
        end: index + entity.entity.length,
        label: entity.label,
      });
      
      searchPos = index + entity.entity.length;
    }
  });

  // Sort by start position
  highlights.sort((a, b) => a.start - b.start);

  // Merge overlapping highlights
  const merged: typeof highlights = [];
  highlights.forEach((h) => {
    if (merged.length === 0 || merged[merged.length - 1].end < h.start) {
      merged.push(h);
    } else {
      const last = merged[merged.length - 1];
      if (h.end > last.end) {
        last.end = h.end;
      }
    }
  });

  // Build the highlighted text
  const parts: JSX.Element[] = [];
  let lastIndex = 0;

  merged.forEach((highlight, idx) => {
    // Add text before highlight
    if (highlight.start > lastIndex) {
      parts.push(
        <span key={`text-${idx}`}>
          {text.substring(lastIndex, highlight.start)}
        </span>
      );
    }

    // Add highlighted entity
    parts.push(
      <mark
        key={`entity-${idx}`}
        className="bg-[hsl(var(--entity-bg))] text-[hsl(var(--entity-highlight))] px-1 rounded font-medium transition-all duration-300 hover:bg-accent/20"
        title={highlight.label}
      >
        {text.substring(highlight.start, highlight.end)}
      </mark>
    );

    lastIndex = highlight.end;
  });

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(<span key="text-end">{text.substring(lastIndex)}</span>);
  }

  return <p className="text-foreground leading-relaxed">{parts}</p>;
};
