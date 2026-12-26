"""Read literal course data without running any of the application JavaScript."""
import ast
import json
import re
from pathlib import Path

source = Path('index.html').read_text()
listening = Path('listening-data.js').read_text()


def array(name, text=source):
    start = re.search(r'\b' + re.escape(name) + r'\s*=\s*(?=\[)', text).end()
    return json.JSONDecoder().raw_decode(text, start)[0]


def lines(name):
    block = re.split('const ' + name + r'\s*=\s*\[', source, maxsplit=1)[1].split('\n];', 1)[0]
    return ast.literal_eval('[' + re.sub(r'(?m),?\s*//[^\n]*$', ',', block) + ']')


levels = ['A1','A2','B1','B2','C1','C2']
stories = array('rows')
translations = lines('storyPairs')
notes = lines('lessonNotes')
words = lines('levelVocabulary')
grammar = array('grammarDetails')
questions = array('writtenData')
reading = array('reading')
cases = array('clinics') + json.JSONDecoder().raw_decode(source.split('clinics.push(...')[1])[0]
software = array('software')
labs = array('labs')
school = array('liseContent')
audio = array('ears', listening)
children = re.findall(r"\{title:'([^']+)',emoji:'([^']+)',q:'([^']+)'", source)
if not (len(stories) == len(translations) == 60 and len(words) == len(grammar) == len(notes) == 6
        and len(audio) == 12 and len(questions) == len(cases) == len(software) == 36
        and len(labs) == 12 and len(school) == 30 and len(children) == 6):
    raise ValueError('Lesson layout changed. Update the catalogue and its app routes together.')


# The scheduler indexes these units by level. Reject missing, reordered or
# incomplete entries before they can silently break a day or a narration clip.
course = Path('lessons.js').read_text()
for group, per_level in [('core', 5), ('social', 5), ('medical', 1), ('software', 1),
                         ('business', 1), ('ear', 2), ('school', None), ('exam', None), ('kids', None)]:
    entries = course.split(group + ': `', 1)[1].split('`', 1)[0].splitlines()
    count = {'exam': 10, 'kids': 6, 'school': len(school)}.get(group)
    if len(entries) != (count or len(levels) * per_level):
        raise ValueError(f'Unexpected unit count in {group}')
    for n, entry in enumerate(entries):
        level, title, glossary, rule, chunks, translation = entry.split('|')
        terms = glossary.split(',')
        if not all((title, rule, translation)) or len(terms) < 3 or len(chunks.split('/')) < 3:
            raise ValueError(f'Incomplete lesson {group} {n}')
        if any(len(pair.split(':')) != 2 or not all(pair.split(':')) for pair in terms):
            raise ValueError(f'Incomplete word pair {group} {n}')
        if not count and level != levels[n // per_level]:
            raise ValueError(f'Misplaced lesson {group} {n}')
        if group == 'ear' and chunks.replace('/', ' ') != audio[n][2 if n in (1, 3, 11) else 1]:
            raise ValueError(f'Guided narration mismatch {n}')

anthology = array('anthology', Path('anthology.js').read_text())
if len(set(title for title, _ in anthology)) != 100 or len(anthology) != 100:
    raise ValueError('Expected 100 distinct anthology entries')
for title, paragraphs in anthology:
    if not title or not paragraphs or not all(p.strip() for p in paragraphs):
        raise ValueError('Missing anthology text')
