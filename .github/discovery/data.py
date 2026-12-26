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
        and len(labs) == 12 and len(school) == 24 and len(children) == 6):
    raise ValueError('Lesson layout changed. Update the catalogue and its app routes together.')
