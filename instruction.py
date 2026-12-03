#!/usr/bin/env python3
"""Инструкция пользователя из статей «Базы знаний» → docs/Инструкция Buhuchet.kg.md.

Источник — refDB.json (kbArticles, kbSteps, kbUi, videos): тот же текст, что пользователь видит в
«Базе знаний». Метки статей разворачиваются как в программе (src/js/modules/kb.js):
<kb-screen> — вкладки, элементы экрана и формы модуля, <kb-learn> — шаги уроков модуля,
<kb-video> — название видео. Инструкцию руками не правят: меняют статью и запускают скрипт заново.

Запуск: python3 instruction.py
"""
import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'docs' / 'Инструкция Buhuchet.kg.md'
SECS = ['О платформе', 'Общее', 'Модули', 'Работа с системой', 'Админка']


def version():
    m = re.search(r'<title>[^<]*v(\d+)', (ROOT / 'index.html').read_text(encoding='utf-8'))
    return m.group(1) if m else '?'


def tab_labels():
    """Подписи вкладок модулей: registry.js → функция вкладок → {id, label} в её теле."""
    src = {p.name: p.read_text(encoding='utf-8') for p in (ROOT / 'src' / 'js').rglob('*.js')}
    reg = src['registry.js']
    out = {}
    for mod, fn in re.findall(r"\{id:'(\w+)',title:'[^']*'.*?tabs:(\w+)", reg):
        body = ''
        for text in src.values():
            m = re.search(r'function ' + fn + r'\(\)\{(.*?)\n(?:function |const |/\*|//)', text, re.S)
            if m:
                body = m.group(1)
                break
        out[mod] = re.findall(r"\{id:'(\w+)',label:'([^']+)'", body)
    return out


def step_modules():
    """Модуль шага, как kbMod: mod «Перейти» (G('mod', …)) из kb-lessons.js, иначе первый экран шага."""
    text = (ROOT / 'src' / 'js' / 'modules' / 'kb-lessons.js').read_text(encoding='utf-8')
    return {i: m for i, m in re.findall(r"\{id:'([\w-]+)'[^\n]*?go:G\('(\w+)'", text)}


class Md(HTMLParser):
    """HTML статьи → Markdown: заголовки, абзацы, списки (вложенные ul прямо в ul), жирный, цитаты."""

    def __init__(self, level):
        super().__init__(convert_charrefs=True)
        self.level = level
        self.out = []
        self.line = ''
        self.lists = []
        self.quote = False

    def flush(self):
        t = re.sub(r'[ \t]+', ' ', self.line).strip()
        if t:
            self.out.append(('> ' if self.quote else '') + t)
        self.line = ''

    def blank(self):
        self.flush()
        if self.out and self.out[-1] != '':
            self.out.append('')

    def handle_starttag(self, tag, attrs):
        if tag in ('h4', 'h5'):
            self.blank()
            self.line = '#' * (self.level + (1 if tag == 'h4' else 2)) + ' '
        elif tag == 'p':
            if not self.lists:
                self.blank()
        elif tag in ('ul', 'ol'):
            if not self.lists:
                self.blank()
            else:
                self.flush()
            self.lists.append([tag, 0])
        elif tag == 'li':
            self.flush()
            kind = self.lists[-1] if self.lists else ['ul', 0]
            kind[1] += 1
            pad = '  ' * (len(self.lists) - 1)
            self.line = pad + (f'{kind[1]}. ' if kind[0] == 'ol' else '- ')
        elif tag == 'b':
            self.line += '**'
        elif tag == 'blockquote':
            self.blank()
            self.quote = True
        elif tag == 'br':
            self.flush()

    def handle_endtag(self, tag):
        if tag in ('h4', 'h5', 'p'):
            if self.lists:
                self.flush()
            else:
                self.blank()
        elif tag in ('ul', 'ol'):
            self.flush()
            self.lists.pop()
            if not self.lists:
                self.blank()
        elif tag == 'li':
            self.flush()
        elif tag == 'b':
            self.line += '**'
        elif tag == 'blockquote':
            self.blank()
            self.quote = False

    def handle_data(self, data):
        self.line += data.replace('\n', ' ')

    def text(self):
        self.blank()
        s = '\n'.join(self.out).strip()
        return re.sub(r'\*\*\s*\*\*', '', s).replace('** ', '** ').strip()


def main():
    ref = json.loads((ROOT / 'data' / 'refDB.json').read_text(encoding='utf-8'))
    ui = ref.get('kbUi') or {}
    tabs = tab_labels()
    smod = step_modules()
    vids = {v['id']: v for v in ref.get('videos') or []}
    e = html.escape

    def li(n, x):
        return f'<li><b>{e(n)}</b>{" — " + e(x) if x else ""}</li>'

    def screen(mod):
        h = ''
        tl = tabs.get(mod) or []
        if tl:
            h += '<h5>Вкладки</h5><ul>' + ''.join(li(f'«{lab}»', (ui.get('tabs') or {}).get(f'{mod}.{tid}', '')) for tid, lab in tl) + '</ul>'
        sc = (ui.get('screens') or {}).get(mod) or []
        if sc:
            items = []
            for k in sc:
                el = next((x for x in ui.get('els') or [] if x.get('id') == k), None)
                if el:
                    items.append(li(el['t'], el.get('x', '')))
                elif k in (ui.get('plates') or {}):
                    items.append(li(f'Плашка «{k}»', ui['plates'][k]))
                else:
                    items.append(li(f'«{k}»', (ui.get('buttons') or {}).get(k) or (ui.get('addItems') or {}).get(k) or ''))
            h += '<h5>Кнопки и элементы экрана</h5><ul>' + ''.join(items) + '</ul>'
        for f in ui.get('artForms') or []:
            if f.get('mod') != mod:
                continue
            h += f'<h5>{e(f["t"])}</h5>' + (f'<p>{e(f["x"])}</p>' if f.get('x') else '') + '<ul>'
            for k in f['fields']:
                d = (ui.get('fields') or {}).get(k) or {}
                h += li((d.get('n') or k) + (' (обязательно)' if d.get('req') else ''), d.get('x', ''))
            h += '</ul>'
        return h

    def learn(mod):
        st = [s for s in ref['kbSteps'] if s.get('active') is not False
              and (smod.get(s['id']) or (s.get('at') or [''])[0].split('.')[0]) == mod]
        vs = [v for v in vids.values() if v.get('mod') == mod and v.get('status') == 'Опубликовано' and not v.get('del')]
        if not st and not vs:
            return '<p>Уроков и видео по этому модулю пока нет.</p>'
        h = ''
        if st:
            h += '<p>Шаги уроков в «Базе знаний» → «Уроки»:</p><ul>' + ''.join(
                f'<li>{e(s["t"])}{" — посмотреть" if s.get("learn") else ""}</li>' for s in st) + '</ul>'
        if vs:
            h += '<p>Видео: ' + ', '.join(f'«{e(v["t"])}»' for v in vs) + '</p>'
        return h

    def expand(a):
        s = a.get('html') or ''
        s = re.sub(r'<kb-screen data-mod="([^"]+)"></kb-screen>', lambda m: screen(m.group(1)), s)
        s = re.sub(r'<kb-learn data-mod="([\w-]+)"></kb-learn>', lambda m: learn(m.group(1)), s)
        s = re.sub(r'<kb-video data-id="([\w-]+)"></kb-video>',
                   lambda m: f'<b>Видео:</b> «{e(vids[m.group(1)]["t"])}»' if m.group(1) in vids else '', s)
        return s

    arts = [a for a in ref['kbArticles'] if a.get('active') is not False]
    arts.sort(key=lambda a: SECS.index(a['sec']) if a['sec'] in SECS else len(SECS))
    ver = version()
    out = ['# Инструкция пользователя Buhuchet.kg', '',
           f'Собрана из статей «Базы знаний» прототипа v{ver} скриптом `instruction.py`: текст тот же, что в программе '
           '(«База знаний» → «Статьи»). Руками этот файл не правят: меняют статью в Админке («Материалы для пользователей») '
           'или в `data/refDB.json` и запускают скрипт заново.', '', '## Оглавление', '']
    n = 0
    sec = None
    toc = []
    body = []
    for a in arts:
        if a['sec'] != sec:
            sec = a['sec']
            toc.append(f'\n**{sec}**\n')
            body.append(f'# {sec}')
        n += 1
        anchor = re.sub(r'[^\w\- ]', '', a['t'].lower()).strip().replace(' ', '-')
        toc.append(f'- [{a["t"]}](#{anchor})')
        p = Md(2)
        p.feed(expand(a))
        # Номера подразделов в статьях («12.1.») — от прежней инструкции; здесь разделы без номеров
        text = re.sub(r'^(#+ )\d+(?:\.\d+)+\.? ', r'\1', p.text(), flags=re.M)
        body.append(f'## {a["t"]}\n\n{text}')
    out.append('\n'.join(toc).strip())
    out.append('')
    out.append('\n\n'.join(body))
    OUT.write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
    print(f'Собрано: {OUT} ({n} статей, {OUT.stat().st_size // 1024} КБ)')


if __name__ == '__main__':
    main()
