
import re
import json
import html

def parse_gdpr(html_file, output_file):
    with open(html_file, 'r', encoding='utf-8') as f:
        content = f.read()

    # Regex for Article headers
    # <p class="oj-ti-art">Article 46</p>
    p_art_regex = re.compile(r'<p[^>]*class=["\']?oj-ti-art["\']?[^>]*>\s*Article\s+(\d+)\s*</p>', re.IGNORECASE)
    
    # Regex for Title
    # <p class="eli-title">Transfers subject to appropriate safeguards</p>
    p_title_regex = re.compile(r'<p[^>]*class=["\']?eli-title["\']?[^>]*>(.*?)</p>', re.IGNORECASE | re.DOTALL)
    
    matches = list(p_art_regex.finditer(content))
    
    articles = {}
    
    for i, match in enumerate(matches):
        article_num = int(match.group(1))
        
        # We only care about 46 to 99
        if article_num < 46 or article_num > 99:
            continue
            
        start_idx = match.end()
        end_idx = matches[i+1].start() if i + 1 < len(matches) else len(content)
        
        article_html = content[start_idx:end_idx]
        
        # Extract title
        title_match = p_title_regex.search(article_html)
        title = "Title not found"
        body_html = article_html
        
        if title_match:
            title = clean_text(title_match.group(1))
            body_html = article_html[title_match.end():]
        
        body_text = clean_html(body_html)
        
        articles[article_num] = {
            "title": title,
            "content": body_text
        }
        
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(articles, f, indent=2)
        
    print(f"Extracted {len(articles)} articles.")

def clean_text(text):
    text = html.unescape(text)
    text = re.sub(r'<[^>]+>', '', text)
    return text.strip()

def clean_html(html_str):
    # Replace block tags with newlines
    html_str = re.sub(r'</?(p|div|br|li)[^>]*>', '\n', html_str, flags=re.IGNORECASE)
    
    # Remove script/style
    html_str = re.sub(r'<(script|style)[^>]*>.*?</\1>', '', html_str, flags=re.IGNORECASE | re.DOTALL)
    
    # Remove comment
    html_str = re.sub(r'<!--.*?-->', '', html_str, flags=re.DOTALL)
    
    # Unescape
    text = html.unescape(html_str)
    
    # Remove other tags
    text = re.sub(r'<[^>]+>', '', text)
    
    # Fix multiple newlines
    text = re.sub(r'\n\s*\n', '\n\n', text)
    
    return text.strip()

if __name__ == "__main__":
    parse_gdpr("gdpr_full.html", "gdpr_remaining.json")
