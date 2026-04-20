
import json

def get_chapter(num):
    if 44 <= num <= 50: return "V"
    if 51 <= num <= 59: return "VI"
    if 60 <= num <= 76: return "VII"
    if 77 <= num <= 84: return "VIII"
    if 85 <= num <= 91: return "IX"
    if 92 <= num <= 93: return "X"
    if 94 <= num <= 99: return "XI"
    return ""

def json_to_js(json_file, output_file):
    with open(json_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    # Sort keys numerically
    keys = sorted(data.keys(), key=lambda x: int(x))
    
    current_chapter = ""
    js_output = []
    
    for key in keys:
        article = data[key]
        num = int(key)
        
        # Determine chapter
        chapter = get_chapter(num)
        
        # Start new const block if chapter changes
        if chapter != current_chapter:
            if current_chapter != "":
                js_output.append("];\n")
            
            # If it's V, we are appending to existing, so maybe just name it chapterV_remaining
            # But simpler to just name them chapterVI, etc.
            # For V, since 44-45 are already there, naming this chapterV_part2 is safe.
            var_name = f"chapter{chapter}"
            if chapter == "V":
                var_name = "chapterV_remaining"
            
            js_output.append(f"export const {var_name} = [")
            current_chapter = chapter
            
        title = article['title']
        content = article['content']
        
        # specific fix for "Title not found"
        if title == "Title not found":
            parts = content.split('\n', 1)
            if len(parts) > 0:
                possible_title = parts[0].strip()
                if not possible_title.startswith('1.') and len(possible_title) < 200:
                    title = possible_title
                    if len(parts) > 1:
                        content = parts[1].strip()
                    else:
                        content = ""
        
        content_escaped = content.replace('`', '\\`').replace('${', '\\${')
        
        js_block = f"""    createArticle({num}, "{title}", `{content_escaped}`, "{chapter}"),"""
        js_output.append(js_block)
        
    js_output.append("];\n")
        
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(js_output))
        
    print(f"Generated JS for {len(keys)} articles.")

if __name__ == "__main__":
    json_to_js("gdpr_remaining.json", "gdpr_part3_grouped.js")
