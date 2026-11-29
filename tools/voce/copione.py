# Copione del coach "arrogante glaciale ironico": id -> frase. Numeri scritti in lettere per una pronuncia corretta.
import json, os, re

U = ['zero','uno','due','tre','quattro','cinque','sei','sette','otto','nove','dieci','undici','dodici','tredici','quattordici','quindici','sedici','diciassette','diciotto','diciannove']
T = ['', '', 'venti','trenta','quaranta','cinquanta','sessanta','settanta','ottanta','novanta']
def num(n):
    if n < 20: return U[n]
    if n < 100:
        t, u = divmod(n, 10); w = T[t]
        if u in (1, 8): w = w[:-1]
        return w + ('' if u == 0 else ('tré' if u == 3 else U[u]))
    if n < 200: return 'cento' + ('' if n == 100 else num(n - 100))
    h, r = divmod(n, 100); return U[h] + 'cento' + ('' if r == 0 else num(r))
def cap(s): return s[0].upper() + s[1:]
def durata(s):
    m, r = divmod(s, 60)
    mins = 'un minuto' if m == 1 else f'{num(m)} minuti'
    if r == 0: return mins
    if s <= 90: return f'{num(s)} secondi'
    return f'{mins} e mezzo' if r == 30 else f'{mins} e {num(r)}'

L = {}
def add(k, t): L[k] = t

for i, t in enumerate(["Eccoti, finalmente. Vediamo se oggi fai sul serio.", "Mh. Sei venuto ad allenarti o a farti i selfie? Dai, partiamo.",
                       "Bene. Oggi niente scuse, eh. Iniziamo.", "Allora... facciamo finta che oggi tu abbia voglia. Si parte."]): add(f'start_{i}', t)
add('first', 'Primo esercizio.')
for i, t in enumerate(["Vai.", "Dai, parti.", "Forza. Muoviti.", "Vai... e fallo bene."]): add(f'go_{i}', t)
for i, t in enumerate(["Ancora due. Non fare quella faccia.", "Ultime due. Dai, che ce la fai... forse.", "Due. Stringi i denti.", "Ancora due, e non barare."]): add(f'last2_{i}', t)
for i, t in enumerate(["Dieci secondi. Torna in posizione.", "Mh, dieci secondi. La pausa è quasi finita.", "Dieci secondi. Alzati, dai."]): add(f'ten_{i}', t)
for i, t in enumerate(["Mh. Non male.", "Ok... ci può stare.", "Oh. Finalmente una serie decente.", "Bene. Vedi che quando vuoi...",
                       "Accettabile. Per ora.", "Pulita. Mi hai quasi impressionato."]): add(f'praise_{i}', t)
for s in range(45, 271, 15): add(f'rest_{s}', f'Recupera. {cap(durata(s))}.')
for n in range(3, 6):
    for k in range(2, n): add(f'set_{k}_{n}', f'Serie {num(k)} di {num(n)}.')
for i, t in enumerate(["Ultima serie. Fammi vedere qualcosa.", "Ultima. Adesso si vede chi sei.", "Ultima serie... e poi ti lascio respirare.", "Ultima. Non deludermi."]): add(f'lastset_{i}', t)
for s in range(2, 6):
    for r in range(5, 21): add(f'scheme_{s}_{r}', f'{cap(num(s))} serie da {num(r)}.')
for m in list(range(5, 21)) + [25, 30]: add(f'cardio_{m}', f'Riscaldamento: {num(m)} minuti, ritmo comodo. Non partire come un matto.')
for sec in (20, 30, 40, 45, 50, 60, 90): add(f'plank_{sec}', f'Tieni la posizione per {num(sec)} secondi. E non tremare.')
add('inc_1', 'Oggi un chilo in più. Piano piano, eh.')
add('inc_2', 'Oggi due chili in più... e non voglio sentire lamentele.')
add('inc_2.5', 'Oggi mettiamo due chili e mezzo in più... e non voglio sentire lamentele.')
add('inc_5', 'Oggi cinque chili in più. Sì, hai capito bene.')
for i, t in enumerate(["Esercizio finito. Sopravvissuto, complimenti. Prossimo.", "Fatto. Non era poi così difficile, no? Prossimo.", "Bene, avanti. Prossimo."]): add(f'chg_{i}', t)
add('chg_last', 'Bene. Ultimo esercizio, finalmente.')
for i, t in enumerate(["Hai tre minuti. Bevi qualcosa, e non sparire.", "Tre minuti per cambiare attrezzo. Non di più.", "Tre minuti. Sciogli le spalle e torna qui."]): add(f'chgtail_{i}', t)
for i, t in enumerate(["Ah, è dura? Ok, trenta secondi in più. Non abituarti.", "Va bene, respira. Trenta secondi extra... ma solo oggi."]): add(f'hard_{i}', t)
for i, t in enumerate(["Metà riscaldamento. Ritmo regolare.", "Sei a metà. Non fermarti adesso."]): add(f'half_{i}', t)
for i, t in enumerate(["Finito. Non male, per essere te. Vai a bere.", "Allenamento chiuso. Oggi te lo sei guadagnato... quasi.",
                       "Bene. Ci vediamo alla prossima. E non saltarla.", "Fatto. Visto che si poteva fare?"]): add(f'done_{i}', t)
add('deferred', "Ultimo giro. Quell'attrezzo di prima era occupato... guarda se adesso è libero.")
add('next_generic', 'Prossimo attrezzo.')
add('test_0', 'Ciao. Sono il tuo coach. Oggi si spinge... vediamo se reggi.')
add('test_1', 'Mh. Tutto qui? Dai... ultima serie. Fammi vedere qualcosa.')

# nomi degli esercizi del catalogo (letti dall'app per restare allineati)
cat = open(os.path.join(os.path.dirname(__file__), '../../app/src/catalog.ts'), encoding='utf-8').read()
for eid, name in re.findall(r"\['([a-z_]+)', '([^']+)', '[a-z]+', '[a-z]+'", cat):
    add(f'ex_{eid}', re.sub(r'\s*\(.*?\)', '', name) + '.')

os.makedirs(os.path.dirname(__file__), exist_ok=True)
json.dump(L, open(os.path.join(os.path.dirname(__file__), 'copione.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(L), 'frasi')
