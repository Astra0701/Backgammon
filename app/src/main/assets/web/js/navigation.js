window.Nav={
  go(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id));this.close();},
  open(id){this.close();document.getElementById(id).classList.add('open');},
  close(){document.querySelectorAll('.modal').forEach(m=>m.classList.remove('open'));}
};
