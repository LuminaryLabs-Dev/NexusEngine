#![allow(dead_code,unused_mut,unused_variables)]
#[derive(Clone)]
enum V {Null, Bool(bool), Number(f64), Text(String), Array(Vec<V>), Object(Vec<(String,V)>)}
fn quote(s:&str)->String{
    let mut result=String::from("\"");
    for ch in s.chars(){match ch{
        '"'=>result.push_str("\\\""), '\\'=>result.push_str("\\\\"),
        '\0'..='\u{1f}'=>result.push_str(&format!("\\u{:04x}",ch as u32)),
        _=>result.push(ch),
    }}
    result.push('"');result
}
fn number(n:f64)->V {assert!(n.is_finite(),"Expected finite number");V::Number(n)}
fn numbers(v:Vec<f64>)->V {V::Array(v.into_iter().map(number).collect())}
fn vector(v:[f64;3])->V {V::Object(["x","y","z"].into_iter().zip(v).map(|(k,n)|(k.into(),number(n))).collect())}
fn quaternion(v:[f64;4])->V {V::Object(["x","y","z","w"].into_iter().zip(v).map(|(k,n)|(k.into(),number(n))).collect())}
impl V {
    fn numbers(&self)->Vec<f64> {if let V::Array(a)=self {a.iter().map(V::num).collect()}else{panic!("Expected numeric array")}}
    fn num(&self)->f64{if let V::Number(n)=self{*n}else{panic!("Expected number")}}
    fn flag(&self)->bool{if let V::Bool(b)=self{*b}else{panic!("Expected boolean")}}
    fn quaternion(&self)->[f64;4]{["x","y","z","w"].map(|k|self.get(k).num())}
    fn vector(&self)->[f64;3]{["x","y","z"].map(|k|self.get(k).num())}
    fn get(&self,k:&str)->&V{
        match self{
            V::Object(o)=>o.iter().find(|(s,_)|s==k).map(|(_,v)|v),
            V::Array(a)=>k.parse::<usize>().ok().filter(|i|i.to_string()==k).and_then(|i|a.get(i)),
            _=>None,
        }.unwrap_or_else(||panic!("Missing field {}",k))
    }
    fn read(&self,path:&V)->V{
        let V::Array(p)=path else{panic!("Expected array")};
        assert!(p.len()<=32,"Reference depth exceeded");
        let mut v=self;
        for (i,k) in p.iter().enumerate(){
            if let (V::Array(a),V::Text(name))=(v,k){
                if name=="length" && i+1==p.len(){return number(a.len() as f64)}
            }
            v=match k{
                V::Text(s)=>v.get(s),
                V::Number(n) if n.fract()==0. && n.abs()<=9007199254740991.=>v.get(&(*n as i64).to_string()),
                _=>panic!("Invalid field"),
            }
        }
        v.clone()
    }
    fn set(&mut self,k:&str,s:&str,schema:&V){
        let (V::Object(o),V::Text(t))=(self,schema) else{panic!("Invalid inputs")};
        let value=&mut o.iter_mut().find(|(key,_)|key==k).expect("Unknown input").1;
        *value=match t.as_str(){
            "boolean"=>V::Bool(s.parse().expect("Expected boolean")),
            "number"=>number(s.parse().expect("Expected number")),
            "integer"=>{let n:f64=s.parse().expect("Expected integer");assert!(n.fract()==0. && n.abs()<=9007199254740991.);number(n)},
            "string"=>V::Text(s.to_owned()),
            _=>panic!("Override requires a scalar port"),
        }
    }
    fn json(&self)->String{
        match self{
            V::Null=>"null".into(), V::Bool(b)=>b.to_string(), V::Number(n)=>n.to_string(), V::Text(s)=>quote(s),
            V::Array(a)=>format!("[{}]",a.iter().map(V::json).collect::<Vec<_>>().join(",")),
            V::Object(o)=>format!("{{{}}}",o.iter().map(|(k,v)|format!("{}:{}",quote(k),v.json())).collect::<Vec<_>>().join(",")),
        }
    }
}
