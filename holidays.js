/* Official labour holidays applicable to Catalonia. No municipal / Aran-specific substitutions.
   Sources and coverage documented in README.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QIntervalHolidays = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const names = {
    newYear: ['Año Nuevo','Cap d’Any','New Year’s Day'],
    epiphany: ['Reyes','Reis','Epiphany'],
    goodFriday: ['Viernes Santo','Divendres Sant','Good Friday'],
    easterMonday: ['Lunes de Pascua','Dilluns de Pasqua','Easter Monday'],
    labour: ['Fiesta del Trabajo','Festa del Treball','Labour Day'],
    stJohn: ['San Juan','Sant Joan','St John’s Day'],
    assumption: ['Asunción','Assumpció','Assumption Day'],
    diada: ['Diada de Cataluña','Diada de Catalunya','National Day of Catalonia'],
    nationalDay: ['Fiesta Nacional de España','Festa Nacional d’Espanya','National Day of Spain'],
    allSaints: ['Todos los Santos','Tots Sants','All Saints’ Day'],
    constitution: ['Día de la Constitución','Dia de la Constitució','Constitution Day'],
    immaculate: ['Inmaculada Concepción','Immaculada Concepció','Immaculate Conception'],
    christmas: ['Navidad','Nadal','Christmas Day'],
    stStephen: ['San Esteban','Sant Esteve','St Stephen’s Day']
  };
  // National = national holiday applied in Catalonia (even if replaceable); regional = Catalan holiday.
  const regional = new Set(['easterMonday','stJohn','diada','stStephen']);
  const dates = {
    2025: {'01-01':'newYear','01-06':'epiphany','04-18':'goodFriday','04-21':'easterMonday','05-01':'labour','06-24':'stJohn','08-15':'assumption','09-11':'diada','11-01':'allSaints','12-06':'constitution','12-08':'immaculate','12-25':'christmas','12-26':'stStephen'},
    2026: {'01-01':'newYear','01-06':'epiphany','04-03':'goodFriday','04-06':'easterMonday','05-01':'labour','06-24':'stJohn','08-15':'assumption','09-11':'diada','10-12':'nationalDay','12-08':'immaculate','12-25':'christmas','12-26':'stStephen'},
    2027: {'01-01':'newYear','01-06':'epiphany','03-26':'goodFriday','03-29':'easterMonday','05-01':'labour','06-24':'stJohn','09-11':'diada','10-12':'nationalDay','11-01':'allSaints','12-06':'constitution','12-08':'immaculate','12-25':'christmas'}
  };
  const pad = n => String(n).padStart(2,'0');
  const languageIndex = {es:0,ca:1,en:2};
  function supports(year) { return Object.hasOwn(dates, year); }
  function lookup(date, lang = 'es') {
    const id = dates[date.y]?.[`${pad(date.m)}-${pad(date.d)}`];
    if (!id) return null;
    return {id, name:names[id][languageIndex[lang] ?? 0], scope:regional.has(id) ? 'regional' : 'national'};
  }
  function forMonth(y,m,lang) {
    if (!supports(y)) return [];
    return Object.keys(dates[y]).filter(k=>k.startsWith(`${pad(m)}-`)).sort().map(k=>({d:Number(k.slice(3)),...lookup({y,m,d:Number(k.slice(3))},lang)}));
  }
  return {supports, lookup, forMonth, years:Object.keys(dates).map(Number)};
});
