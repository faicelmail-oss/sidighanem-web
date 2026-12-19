const forms=require('./forms.json');
const byCategory={design:'maison-sarayan',beauty:'huilarome',industry:'itrane-marbre',services:'event-print',food:'comptoir-paysan'};
const other={
design:[['Mobilier sur mesure','Luminaires','Décoration et arts de la table','Textiles et tapis'],['Custom furniture','Lighting','Decor and tableware','Textiles and rugs'],['أثاث حسب الطلب','إنارة','ديكور وأواني المائدة','منسوجات وزرابي']],
art:[['Œuvre ou galerie','Exposition','Commande artistique'],['Artwork or gallery','Exhibition','Art commission'],['عمل فني أو معرض','معرض فني','طلب عمل فني']],
fashion:[['Vêtements','Accessoires','Fabrication sur demande'],['Clothing','Accessories','Custom production'],['ملابس','إكسسوارات','تصنيع حسب الطلب']],
auto:[['Pièces et accessoires','Entretien ou réparation','Équipement professionnel'],['Parts and accessories','Maintenance or repair','Workshop equipment'],['قطع غيار وإكسسوارات','صيانة أو إصلاح','معدات مهنية']],
health:[['Matériel et fournitures','Services professionnels','Autre recherche'],['Equipment and supplies','Professional services','Other sourcing request'],['معدات ولوازم','خدمات مهنية','طلب آخر']],
services:[['Impression et signalétique','Équipement professionnel','Prestation de service'],['Printing and signage','Business equipment','Professional services'],['طباعة ولافتات','معدات مهنية','خدمات مهنية']],
industry:[['Matériaux et fournitures','Fabrication sur mesure','Machines et équipements'],['Materials and supplies','Custom manufacturing','Machinery and equipment'],['مواد ولوازم','تصنيع حسب الطلب','آلات ومعدات']],
other:[['Fournisseur','Produit ou équipement','Service'],['Supplier','Product or equipment','Service'],['مورّد','منتج أو معدات','خدمة']]
};
module.exports=(r,l,e)=>{
 const table=other[r.category];
 const f=forms[r.id]?.[l]||forms[byCategory[r.category]||'maison-sarayan'][l];
 if(forms[r.id]?.[l]||(!table&&byCategory[r.category]))return f;
 const ix=['fr','en','ar'].indexOf(l),title=['Vous cherchez un fournisseur à Sidi Ghanem ?','Looking for a supplier in Sidi Ghanem?','هل تبحث عن مورّد في سيدي غانم؟'][ix];
 return f.replace(/(<h2 id="sg-sourcing-title">).*?(<\/h2>)/,'$1'+title+'$2').replace(/(<select name="need" required><option value="">.*?<\/option>).*?(<\/select>)/,(_,a,b)=>a+(table||other.other)[ix].map(x=>'<option value="'+e(x)+'">'+e(x)+'</option>').join('')+b);
};
