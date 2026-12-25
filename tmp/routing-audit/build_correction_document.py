import json
from pathlib import Path
from collections import defaultdict
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT

base=Path(__file__).parent
src=json.loads((base/'document-source.json').read_text())
groups=defaultdict(list)
for i,r in enumerate(src['rows'][1:],2):
    if str(r[1]).strip(): groups[str(r[1]).strip().upper()].append((i,r))
dupes={k:v for k,v in groups.items() if len(v)>1}
doc=Document()
sec=doc.sections[0]
sec.page_width=Inches(8.5); sec.page_height=Inches(11)
sec.top_margin=sec.bottom_margin=Inches(.65)
sec.left_margin=sec.right_margin=Inches(.7)
for name in ['Normal','Title','Heading 1','Heading 2']:
    st=doc.styles[name]; st.font.name='Calibri'; st.font.color.rgb=RGBColor(0,0,0)
doc.styles['Normal'].font.size=Pt(11)
doc.styles['Normal'].paragraph_format.space_after=Pt(7)
doc.styles['Normal'].paragraph_format.line_spacing=1.05
doc.styles['Title'].font.size=Pt(23)
doc.styles['Heading 1'].font.size=Pt(16)
doc.styles['Heading 2'].font.size=Pt(12)
footer=sec.footer.paragraphs[0];footer.alignment=2
footer.add_run('Dealer master correction request  |  ')
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)
for run in footer.runs: run.font.size=Pt(9)
def p(t): return doc.add_paragraph(t)
def h(t): doc.add_heading(t,level=1)
def sub(t): doc.add_heading(t,level=2)
def table(headers,rows,widths):
    t=doc.add_table(rows=1, cols=len(headers));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
    for c,w in zip(t.columns,widths):c.width=Inches(w)
    for c,txt in zip(t.rows[0].cells,headers):c.text=txt
    rep=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(rep)
    for row in rows:
        for c,txt in zip(t.add_row().cells,row):c.text=str(txt)
    for ri,row in enumerate(t.rows):
        pr=row._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
        for ci,c in enumerate(row.cells):
            c.width=Inches(widths[ci]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
            cp=c._tc.get_or_add_tcPr();b=OxmlElement('w:tcBorders')
            for side in ['top','left','bottom','right']:
                e=OxmlElement('w:'+side);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'4');e.set(qn('w:color'),'D9D9D9');b.append(e)
            cp.append(b)
            shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E5EBF1' if ri==0 else 'FFFFFF');cp.append(shade)
            margins=OxmlElement('w:tcMar')
            for side,value in [('top','55'),('bottom','55'),('left','85'),('right','85')]:
                e=OxmlElement('w:'+side);e.set(qn('w:w'),value);e.set(qn('w:type'),'dxa');margins.append(e)
            cp.append(margins)
            for para in c.paragraphs:
                para.paragraph_format.space_after=Pt(0);para.paragraph_format.line_spacing=1
                for run in para.runs:run.font.size=Pt(10.5);run.bold=ri==0
    return t

doc.add_paragraph('Dealer master corrections required',style='Title')
p('Review date 15 December 2026')
p('Please correct the master contact sheet before it is uploaded again. Conflicting manager codes can send dealer information to the wrong manager. Duplicate dealer rows can also cause inconsistent contact selection. Confirm the correct values rather than deleting the first or last duplicate automatically.')
p('Source workbook: '+src['file']+'\nWorksheet: '+src['sheet']+'\nScope: 633 dealer rows. All row references below are Excel row numbers, including the header in row 1. They refer to this original file and will change after rows are deleted.')
h('1 Resolve manager ownership conflicts')
sub('ST004 is assigned to two different managers')
p('Rows 48–50 assign ST004 to BHASIN SIR at gsbhasin@arb-bearings.com. Rows 257–272, 622, 630 and 631 assign the same code to NILAKAR RAJAN GHOSH at nilakar@arb-bearings.com. The latter 19 rows represent 17 distinct dealers.')
table(['Excel row','Dealer code','Dealer assigned to Bhasin'],[
['48','D26948','Pankaj Sales'],['49','D26962','Aggarwal Beairng Agencies'],['50','D26978','M/S. Gir Raj Enterprises']], [.8,1.2,5.1])
p('Required correction: confirm whether the three Bhasin rows should use ST014, which is used elsewhere for Bhasin. Keep each manager code linked to one confirmed name and email. Nilakar’s rows currently specify area manager N K JHA at nk@arb-bearings.com. Preserve that assignment unless the business owner confirms a change.')
sub('Two dealers have conflicting manager assignments')
table(['Dealer','Excel rows','Conflicting assignments'],[
['D26958\nBearing House Katni','23 and 78','ST001 ARIF KHAN / ST002 GOURAV KUMAR YAGNIK'],
['D26987\nRidhi Sidhi Automobiles','281 and 337','ST015 PRAKASH SINHA / ST008 RAMCHANDRA']], [2.45,1,3.65])
p('Required correction: confirm the responsible manager for each dealer and retain one authoritative dealer row.')

doc.add_page_break();h('2 Consolidate all 22 duplicate dealer codes')
p('Each code below appears twice: 44 rows represent 22 dealers. Consolidate each pair into one complete record after resolving differences. Preserve verified contact information and standardize the dealer name.')
table(['Dealer code','Dealer name','Excel rows'],[[k,v[0][1][2],', '.join(str(i) for i,r in v)] for k,v in dupes.items()],[1.05,4.8,1.25])
p('Manager conflicts: D26958 and D26987. Dealer email conflicts: D26941 and D26938. Other pairs also need comparison of phone numbers, contact names and spelling before consolidation.')

doc.add_page_break();h('3 Verify contact details and dealer identifiers')
sub('Conflicting dealer email addresses')
table(['Dealer','Excel row','Email in the sheet'],[
['D26941 Sunseed Solutions','184','aatifbulla@gmail.com'],['D26941 Sunseed Solutions','185','vishalraju.sharma@gmail.com'],
['D26938 Ashok Auto Agency','263','ashokauto.ghy@gmail.com'],['D26938 Ashok Auto Agency','265','ashakauto.ghy@gmail.com']],[2.4,.75,3.95])
p('Confirm the intended recipient with the dealer or responsible manager. Do not assume that similar spelling means both addresses are valid. Keep one verified email list in the consolidated row.')
sub('Two mobile columns need distinct meanings')
p('Columns F and G both use PARTY MOBILE NO. as their visible header; one has trailing whitespace. Confirm which number should receive reminders and label the columns distinctly. The application’s importer must explicitly support the selected primary and alternate fields.')
table(['Dealer and rows','Values requiring preservation or confirmation'],[
['D26957 — 21, 26','F: 9425918256 on both rows. G: 9425918258 on row 21, blank on row 26.'],
['D26946 — 262, 266','F: 7063947511 on both rows. G: 9474290788 on row 262, blank on row 266.'],
['D26955 — 580, 603','F: 8340532002 on both rows. G: 7250856041 on row 580, blank on row 603.'],
['D26956 — 598, 604','Row 598: F 9955285417, G 7541092834. Row 604: F 7541092834, G blank.']],[2.1,5])
sub('Confirm dealer codes containing a space and C')
p('Row 117: D26960 C — MAYUR SALES AGENCY. Row 632: D261051 C — PATHAK LUBRICANTS & SPARE PARTS. Confirm whether C is part of the official dealer code. Use the same confirmed code in the master and due sheet. Do not remove the suffix without checking the accounting record.')
sub('Keep area manager assignments explicit')
p('Blank area-manager fields must remain blank where no area manager is assigned. Do not copy another manager’s area assignment merely to fill empty cells. Where an area manager is assigned, verify the code, name and email together.')

doc.add_page_break();h('4 Return the corrected workbook')
p('Please return one corrected master workbook and identify any dealer or manager assignment that still requires confirmation. Do not upload an unresolved version.')
for t in [
'Use one row per confirmed dealer code and retain all verified contact details when merging duplicates.',
'Ensure each manager code has one consistent manager name and email. Resolve the ST004 conflict first.',
'Confirm the owners of D26958 and D26987 and the correct emails for D26941 and D26938.',
'Confirm the reminder mobile number and separate the primary and alternate phone fields.',
'Confirm the two C-suffix identifiers and align them with the due sheet.',
'Keep area-manager fields blank for dealers without an assigned area manager.',
'Record unresolved questions instead of guessing a manager, email address or phone number.'
]: doc.add_paragraph(t,style='List Bullet')
h('5 Application team actions before upload')
p('Correcting Excel is necessary, but it will not clear all existing routing errors. A local simulation of a replacement upload with this file retained old manager memberships. The application team must complete the following work before treating the next upload as a full correction.')
for t in [
'Rebuild manager dealer lists from the validated current master instead of retaining old assignments. Six Bhasin dealers currently remain in Rahul’s old list: D23071, D23540, D24729, D24737, D24760 and D26966.',
'Remove the old ST004 membership for Shree Jagdamba Trading Co, D23439. Excel row 47 correctly specifies Bhasin ST014, but existing application assignments put the dealer in both report groups.',
'Use one validated manager assignment per dealer for reminders and reports. Prevent name-based matching from mixing manager groups, and prevent old profiles from overwriting corrected master values.',
'Reject conflicting dealer and manager identities during upload. Align phone-column handling and C-suffix code handling with the confirmed source definitions.',
'After the software repair, use a replacement upload rather than appending the corrected rows. Review Nilakar, Bhasin, Jagdamba and area-manager report recipients before sending.',
'Save per-manager report recipients, CCs and delivery outcomes. A corrected master cannot establish or repair historical report delivery.'
]: doc.add_paragraph(t,style='List Bullet')
p('This request documents source-sheet corrections and application follow-up. No workbook edits, live uploads or message sends were performed during this review.')
out=Path.cwd()/'outputs'/'Dealer_Master_Corrections_15_Dec_2026.docx';out.parent.mkdir(exist_ok=True)
doc.save(out)
print(out)
