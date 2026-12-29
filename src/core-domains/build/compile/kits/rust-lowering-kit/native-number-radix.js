// Rust adaptation of V8 DoubleToRadixStringView. See the retained BSD notice.
// Source: https://github.com/v8/v8/blob/69b8e7f26c67882ee9db0d5e7211609a68545daf/src/numbers/conversions.cc
export const nativeNumberRadixRuntime=String.raw`
/*
This license applies to all parts of V8 that are not externally
maintained libraries.  The externally maintained libraries used by V8
are:

  - PCRE test suite, located in
    test/mjsunit/third_party/regexp-pcre/regexp-pcre.js.  This is based on the
    test suite from PCRE-7.3, which is copyrighted by the University
    of Cambridge and Google, Inc.  The copyright notice and license
    are embedded in regexp-pcre.js.

  - Layout tests, located in test/mjsunit/third_party/object-keys.  These are
    based on layout tests from webkit.org which are copyrighted by
    Apple Computer, Inc. and released under a 3-clause BSD license.

  - Strongtalk assembler, the basis of the files assembler-arm-inl.h,
    assembler-arm.cc, assembler-arm.h, assembler-ia32-inl.h,
    assembler-ia32.cc, assembler-ia32.h, assembler-x64-inl.h,
    assembler-x64.cc, assembler-x64.h, assembler.cc and assembler.h.
    This code is copyrighted by Sun Microsystems Inc. and released
    under a 3-clause BSD license.

  - Valgrind client API header, located at third_party/valgrind/valgrind.h
    This is released under the BSD license.

  - The Wasm C/C++ API headers, located at third_party/wasm-api/wasm.{h,hh}
    This is released under the Apache license. The API's upstream prototype
    implementation also formed the basis of V8's implementation in
    src/wasm/c-api.cc.

These libraries have their own licenses; we recommend you read them,
as their terms may differ from the terms below.

Further license information can be found in LICENSE files located in
sub-directories.

Copyright 2014, the V8 project authors. All rights reserved.
Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above
      copyright notice, this list of conditions and the following
      disclaimer in the documentation and/or other materials provided
      with the distribution.
    * Neither the name of Google Inc. nor the names of its
      contributors may be used to endorse or promote products derived
      from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
*/
fn format_radix(value:f64,radix:u32)->Vec<u16>{
 let digits=b"0123456789abcdefghijklmnopqrstuvwxyz";if value==0.0{return vec![48]}
 let negative=value<0.0;let value=value.abs();let mut integer=value.floor();let mut fraction=value-integer;
 let next=f64::from_bits(value.to_bits()+1);let mut delta=((next-value)*0.5).max(f64::from_bits(1));let mut tail=Vec::<u8>::new();
 if fraction>=delta{loop{fraction*=radix as f64;delta*=radix as f64;let digit=fraction as u8;tail.push(digit);fraction-=digit as f64;
   if (fraction>0.5||fraction==0.5&&digit&1!=0)&&fraction+delta>1.0{loop{match tail.pop(){Some(digit)if digit+1<radix as u8=>{tail.push(digit+1);break},Some(_)=>{},None=>{integer+=1.0;break}}}break}
   if fraction<delta{break}
 }}
 let mut head=Vec::<u8>::new();while integer/radix as f64>=9007199254740992.0{integer/=radix as f64;head.push(0)}
 loop{let remainder=integer%(radix as f64);head.push(remainder as u8);integer=(integer-remainder)/(radix as f64);if integer<=0.0{break}}
 let mut result=Vec::new();if negative{result.push(45)}result.extend(head.iter().rev().map(|digit|digits[*digit as usize]as u16));if !tail.is_empty(){result.push(46);result.extend(tail.iter().map(|digit|digits[*digit as usize]as u16));}result
}
`;
