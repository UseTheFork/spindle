export class MD {
  public static heading(text: string, level: number = 2): string {
    return `${"#".repeat(level)} ${text.trim()}`;
  }

  public static bullet(text: string, level: number = 1): string {
    const indent = "  ".repeat(level);
    let stripped = text.trim();
    for (const prefix of ["- ", "* ", "+ "]) {
      if (stripped.startsWith(prefix)) {
        stripped = stripped.slice(prefix.length).trim();
        break;
      }
    }
    return `${indent}- ${stripped.trim()}`;
  }

  public static bulletList(lines: string[], level: number = 1): string {
    if (lines.length === 0) return "";
    const indent = "  ".repeat(level);
    const [firstLine, ...remainingLines] = lines;
    if (firstLine === undefined) return "";
    return [
      MD.bullet(firstLine, level),
      ...remainingLines.map((line) => `${indent}  ${line.trim()}`),
    ].join("\n");
  }

  public static listToText(lines: string[], separator: string = "\n"): string {
    return lines.join(separator);
  }

  public static cleanCommentLines(lines: string[] | string): string {
    const commentLines = typeof lines === "string" ? lines.split("\n") : lines;
    return commentLines.map((line) => line.replace(/^[/#;-]+/, "").trim()).join("\n");
  }
}
