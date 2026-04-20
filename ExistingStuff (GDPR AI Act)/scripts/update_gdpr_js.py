
import os

def update_gdpr_js():
    base_path = "/Users/ALKA/.gemini/antigravity/scratch/aigp-study-tool/src/data/gdprArticles.js"
    new_content_path = "gdpr_part3_grouped.js"
    
    with open(base_path, 'r', encoding='utf-8') as f:
        existing_lines = f.readlines()
        
    with open(new_content_path, 'r', encoding='utf-8') as f:
        new_content = f.read()
        
    # Find insertion point
    insertion_index = -1
    for i, line in enumerate(existing_lines):
        if "// Placeholder for remaining articles" in line:
            insertion_index = i
            break
            
    if insertion_index == -1:
        print("Could not find insertion point!")
        return

    # Keep lines up to insertion point
    final_lines = existing_lines[:insertion_index]
    
    # Append new content (chapter definitions)
    final_lines.append(new_content)
    final_lines.append("\n")
    
    # Append the new articles export
    final_lines.append("// Flatten all articles\n")
    final_lines.append("export const articles = [\n")
    final_lines.append("    ...chapterI,\n")
    final_lines.append("    ...chapterII,\n")
    final_lines.append("    ...chapterIII,\n")
    final_lines.append("    ...chapterIV,\n")
    final_lines.append("    ...chapterV,\n")
    final_lines.append("    ...chapterV_remaining,\n")
    final_lines.append("    ...chapterVI,\n")
    final_lines.append("    ...chapterVII,\n")
    final_lines.append("    ...chapterVIII,\n")
    final_lines.append("    ...chapterIX,\n")
    final_lines.append("    ...chapterX,\n")
    final_lines.append("    ...chapterXI\n")
    final_lines.append("];\n")
    final_lines.append("\n")
    final_lines.append("export default articles;\n")
    
    with open(base_path, 'w', encoding='utf-8') as f:
        f.writelines(final_lines)
        
    print("Successfully updated gdprArticles.js")

if __name__ == "__main__":
    update_gdpr_js()
