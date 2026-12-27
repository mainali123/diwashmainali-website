"""Refresh public portfolio data with GitHub CLI and the Hashnode feed."""
import json
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

query = """{user(login:"mainali123"){
 repositories(privacy:PUBLIC,ownerAffiliations:OWNER,first:5,orderBy:{field:PUSHED_AT,direction:DESC}){
 totalCount nodes{name url}}
 contributionsCollection{contributionCalendar{totalContributions weeks{
 contributionDays{date contributionCount contributionLevel}}}}}}"""
user = json.loads(subprocess.check_output(['gh','api','graphql','-f','query='+query]))['data']['user']
calendar = user['contributionsCollection']['contributionCalendar']
levels = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE']
weeks = [[[d['date'], d['contributionCount'], levels.index(d['contributionLevel'])]
          for d in w['contributionDays']] for w in calendar['weeks']]
data = dict(total=calendar['totalContributions'], repos=user['repositories']['totalCount'],
            weeks=weeks, projects=user['repositories']['nodes'])
feed = 'https://diwashmainali.hashnode.dev/'
items = ET.fromstring(subprocess.check_output(["curl","-fsSL","--retry","3",feed+"rss.xml"])).findall("channel/item")
data['posts'] = [[p.findtext('title'),p.findtext('link')] for p in items if p.findtext('link','').startswith(feed)]
if not data['posts']:
    raise ValueError('Empty publication feed')
Path('scripts/contributions.js').write_text('window.GH_CONTRIBUTIONS = '+json.dumps(data,separators=(',',':'))+';\n')
