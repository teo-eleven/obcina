// Meta descriptions of the shelves, the catalogue and the information pages (PLAN P3).
import type { InfoPageId } from '../types'
import type { CATEGORIES } from './categories'

export const CATEGORY_DESCRIPTIONS: Record<(typeof CATEGORIES)[number]['slug'], string> = {
  dulceturi:
    'Dulceață de afine și de cătină, gem de zmeură și magiun de prune din Bucovina, fierte încet, în loturi mici. Vezi borcanele, prețurile și stocul.',
  miere:
    'Miere de tei, miere polifloră de munte și miere de mană de brad din stupine din Bucovina, la borcan de 500 g. Vezi prețurile și ce mai e în stoc.',
  conserve:
    'Zacuscă cu ciuperci de pădure, zacuscă de vinete și ghebe în saramură, făcute ca pentru iarnă în Bucovina. Vezi borcanele, prețurile și stocul.',
  branzeturi:
    'Brânză de burduf, cașcaval afumat și brânză de oaie în coajă de brad, de la stâne din munții Bucovinei. Vezi gramajul, prețurile și stocul.',
  ceaiuri:
    'Ceai de sunătoare, ceai de cimbrișor și un amestec de seară cu tei și mentă, din plante culese în Bucovina. Vezi prețurile și stocul.',
  'cosuri-cadou':
    'Coșuri cadou cu miere, dulceață, brânză, zacuscă și ceai din Bucovina, gata de dăruit. Vezi ce conține fiecare coș și cât costă.',
}

export const SEARCH_DESCRIPTION =
  'Toate produsele din cămara Obcina: caută după nume și filtrează după preț și stoc dulcețuri, miere, conserve, brânzeturi, ceaiuri și coșuri cadou.'

export const INFO_DESCRIPTIONS: Record<InfoPageId, string> = {
  about:
    'Ce este Obcina, de unde vine numele și ce punem în cămară: produse din Bucovina, în loturi mici, într-un magazin online făcut ca proiect universitar.',
  contact:
    'Cum ne scrii dacă ai o întrebare sau ai găsit o greșeală în magazinul Obcina și unde vezi starea comenzilor tale.',
  delivery:
    'Cât costă livrarea la Obcina, de la ce sumă e gratuită și cum plătești: cu cardul sau ramburs, curierului.',
  returns:
    'Cum returnezi un produs Obcina în 14 zile, ce nu se poate returna și ce facem când un colet ajunge spart sau greșit.',
  privacy:
    'Ce date păstrează magazinul Obcina despre cont, adrese și comenzi, ce servicii le prelucrează și ce poți face tu cu ele.',
}
