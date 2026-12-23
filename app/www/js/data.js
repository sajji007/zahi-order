/* Har kaam (category) ki apni cheezein. Nayi category yahan jorein. */
window.CATS = {
  pinjra: {
    name: 'Pinjra Maker', icon: 'cage', word: 'Pinjra',
    items: ['Murghi pinjra', 'Tota pinjra', 'Kabootar pinjra', 'Battair pinjra', 'Chooza pinjra', 'Khargosh pinjra', 'Dog / cat pinjra'],
    fields: ['Khanay (portion)', 'Manzilein', 'Shakal', 'Jaali ka khana', 'Taar gauge', 'Frame', 'Finish', 'Rang'],
    opts: { Shakal: ['Seedha', 'Gol', 'Folding', 'Stand wala'], Frame: ['Pipe', 'Angle', 'Sariya'], Finish: ['Galvanized', 'Paint', 'Powder coating'], 'Jaali ka khana': ['1/2 inch', '3/4 inch', '1 inch', '1x2 inch', '2 inch'] },
    acc: ['Extra darwaza', 'Taala', 'Gandagi ki tray', 'Pahiye', 'Stand', 'Handle', 'Dana bartan', 'Pani bartan', 'Baithne ki lakri', 'Anday ka dabba'],
    costs: ['Jaali', 'Pipe', 'Paint', 'Welding rod', 'Mazdoori'],
  },
  welding: {
    name: 'Welding (gate, grill)', icon: 'weld', word: 'Cheez',
    items: ['Gate', 'Grill', 'Darwaza', 'Khirki', 'Seerhi', 'Railing', 'Shed', 'Charpai'],
    fields: ['Design', 'Pipe / sheet', 'Gauge', 'Wazan (kg)', 'Finish', 'Rang'],
    opts: { 'Pipe / sheet': ['Pipe', 'Sheet', 'Angle', 'Sariya', 'Patti'], Finish: ['Red oxide', 'Paint', 'Powder coating'] },
    acc: ['Taala', 'Kunda', 'Qabzay', 'Pahiye', 'Chhoti khirki', 'Mauqa par fitting'],
    costs: ['Loha', 'Sheet', 'Paint', 'Welding rod', 'Mazdoori'],
  },
  furniture: {
    name: 'Furniture', icon: 'furn', word: 'Cheez',
    items: ['Bed', 'Almari', 'Sofa', 'Dining table', 'Kursi', 'Showcase', 'Darwaza', 'Side table'],
    fields: ['Lakri', 'Design', 'Polish', 'Kapra / foam', 'Rang'],
    opts: { Lakri: ['Sheesham', 'Kikar', 'Deodar', 'Partal', 'Lasani', 'MDF'], Polish: ['Lacquer', 'Deco paint', 'Haath ki polish'] },
    acc: ['Sheesha', 'Daraz', 'Taala', 'Side table', 'Mauqa par fitting'],
    costs: ['Lakri', 'Sheet', 'Foam / kapra', 'Polish', 'Mazdoori'],
  },
  other: { name: 'Doosra kaam', icon: 'other', word: 'Cheez', items: [], fields: ['Design', 'Rang'], opts: {}, acc: [], costs: ['Maal', 'Mazdoori'] },
};
