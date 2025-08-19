export const save = (key, val) => {
  localStorage.setItem('kraken_'+key, JSON.stringify(val));
};
export const load = (key, def=null) => {
  try{
    const v = localStorage.getItem('kraken_'+key);
    return v ? JSON.parse(v) : def;
  }catch(e){ return def; }
};
