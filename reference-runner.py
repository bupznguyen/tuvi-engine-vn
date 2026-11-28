"""Independent implementation used only for verification, pinned in reference/."""
import json,pathlib,sys,warnings
warnings.filterwarnings('ignore',category=SyntaxWarning)
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent/'reference-lasotuvi'))
from lasotuvi.App import lapDiaBan
from lasotuvi.DiaBan import diaBan
from lasotuvi.AmDuong import timCuc,nguHanh,timTuVi
if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
payload=json.load(sys.stdin)
rows=[]
for item in payload.get('charts',[]):
    # Supply the normalized Vietnamese lunar input; the independent engine is
    # used as a star-placement reference, not as the source of calendar policy.
    chart=lapDiaBan(diaBan,item['day'],item['month'],item['year'],item['timeIndex']+1,1 if item['gender']=='Nam' else -1,False,7)
    year_stem=(item['year']+6)%10+1
    stars={s['saoTen'].casefold():p.cungTen for p in chart.thapNhiCung[1:] for s in p.cungSao if 1<=s['saoID']<=14}
    rows.append({'id':item['id'],'menh':chart.thapNhiCung[chart.cungMenh].cungTen,'than':chart.thapNhiCung[chart.cungThan].cungTen,'cuc':nguHanh(timCuc(chart.cungMenh,year_stem))['cuc'],'stars':stars})
ziwei=[{'cuc':c,'day':d,'branchIndex':timTuVi(c,d)-1} for c in range(2,7) for d in range(1,31)]
json.dump({'charts':rows,'ziweiTable':ziwei},sys.stdout,ensure_ascii=False)
