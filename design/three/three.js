var _$="188";var P$=0,E6=1,w$=2;var P8=1,C$=2,E8=3,q8=0,PJ=1,eJ=2,x9=0,w8=1,q6=2,F6=3,D6=4,T$=5;var F8=100,S$=101,j$=102,y$=103,v$=104,f$=200,h$=201,b$=202,x$=203,g$=204,p$=205,m$=206,l$=207,d$=208,u$=209,c$=210,n$=211,s$=212,i$=213,o$=214,a$=0,r$=1,t$=2,O6=3,e$=4,JZ=5,QZ=6,$Z=7,ZZ=0,WZ=1,KZ=2,J9=0,R6=1,M6=2,k6=3,L6=4,V6=5,B6=6,z6=7;var g9=301,_9=302,C8=303,T8=304,HZ=1000,F7=1001,YZ=1002,SJ=1003,D7=1004;var I6=1005;var fJ=1006,XZ=1007;var D8=1008;var sJ=1009,UZ=1010,GZ=1011,S8=1012,A6=1013,P9=1014,Q9=1015,$9=1016,_6=1017,P6=1018,p9=1020,NZ=35902,EZ=35899,qZ=1021,FZ=1022,O9=1023,m9=1026,R9=1027,DZ=1028,w6=1029,l9=1030,C6=1031;var T6=1033,O7=33776,R7=33777,M7=33778,k7=33779,S6=35840,j6=35841,y6=35842,v6=35843,f6=36196,h6=37492,b6=37496,x6=37488,g6=37489,L7=37490,p6=37491,m6=37808,l6=37809,d6=37810,u6=37811,c6=37812,n6=37813,s6=37814,i6=37815,o6=37816,a6=37817,r6=37818,t6=37819,e6=37820,JQ=37821,QQ=36492,$Q=36494,ZQ=36495,WQ=36283,KQ=36284,V7=36285,HQ=36286;var YQ=0,OZ=1,d9="",RZ="srgb",XQ="srgb-linear",UQ="linear",t0="srgb";var MZ=512,kZ=513,LZ=514,GQ=515,VZ=516,BZ=517,NQ=518,EQ=519;var qQ="300 es",FQ=2000;function AW(J){for(let Q=J.length-1;Q>=0;--Q)if(J[Q]>=65535)return!0;return!1}var _W={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};if(typeof Float16Array<"u")_W.Float16Array=Float16Array;function PW(J){return ArrayBuffer.isView(J)&&!(J instanceof DataView)}function _8(J){return document.createElementNS("http://www.w3.org/1999/xhtml",J)}function zZ(){let J=_8("canvas");return J.style.display="block",J}var $$={},G8=null;function DQ(...J){let Q="THREE."+J.shift();if(G8)G8("log",Q,...J);else console.log(Q,...J)}function IZ(J){let Q=J[0];if(typeof Q==="string"&&Q.startsWith("TSL:")){let $=J[1];if($&&$.isStackTrace)J[0]+=" "+$.getLocation();else J[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return J}function S0(...J){J=IZ(J);let Q="THREE."+J.shift();if(G8)G8("warn",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.warn($.getError(Q));else console.warn(Q,...J)}}function w0(...J){J=IZ(J);let Q="THREE."+J.shift();if(G8)G8("error",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.error($.getError(Q));else console.error(Q,...J)}}function tJ(...J){let Q=J.join(" ");if(Q in $$)return;$$[Q]=!0,S0(...J)}function AZ(J,Q,$){return new Promise(function(Z,W){function K(){switch(J.clientWaitSync(Q,J.SYNC_FLUSH_COMMANDS_BIT,0)){case J.WAIT_FAILED:W();break;case J.TIMEOUT_EXPIRED:setTimeout(K,$);break;default:Z()}}setTimeout(K,$)})}var _Z={[0]:0,[2]:6,[4]:4,[3]:5,[1]:1,[6]:2,[7]:7,[5]:3};class M9{addEventListener(J,Q){if(this._listeners===void 0)this._listeners={};let $=this._listeners;if($[J]===void 0)$[J]=[];if($[J].indexOf(Q)===-1)$[J].push(Q)}hasEventListener(J,Q){let $=this._listeners;if($===void 0)return!1;return $[J]!==void 0&&$[J].indexOf(Q)!==-1}removeEventListener(J,Q){let $=this._listeners;if($===void 0)return;let Z=$[J];if(Z!==void 0){let W=Z.indexOf(Q);if(W!==-1)Z.splice(W,1)}}dispatchEvent(J){let Q=this._listeners;if(Q===void 0)return;let $=Q[J.type];if($!==void 0){J.target=this;let Z=$.slice(0);for(let W=0,K=Z.length;W<K;W++)Z[W].call(this,J);J.target=null}}}var VJ=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var d7=Math.PI/180,q7=180/Math.PI;function j8(){let J=Math.random()*4294967295|0,Q=Math.random()*4294967295|0,$=Math.random()*4294967295|0,Z=Math.random()*4294967295|0;return(VJ[J&255]+VJ[J>>8&255]+VJ[J>>16&255]+VJ[J>>24&255]+"-"+VJ[Q&255]+VJ[Q>>8&255]+"-"+VJ[Q>>16&15|64]+VJ[Q>>24&255]+"-"+VJ[$&63|128]+VJ[$>>8&255]+"-"+VJ[$>>16&255]+VJ[$>>24&255]+VJ[Z&255]+VJ[Z>>8&255]+VJ[Z>>16&255]+VJ[Z>>24&255]).toLowerCase()}function l0(J,Q,$){return Math.max(Q,Math.min($,J))}function wW(J,Q){return(J%Q+Q)%Q}function u7(J,Q,$){return(1-$)*J+$*Q}function B7(J){return Math.pow(2,Math.floor(Math.log2(J)))}function OQ(J){switch(J.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function CW(J,Q){if(Q.constructor===Float32Array||typeof Float16Array<"u"&&Q.constructor===Float16Array)return J;let $=OQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.max(J/$,-1)}function TW(J,Q){if(Q.constructor===Float32Array||typeof Float16Array<"u"&&Q.constructor===Float16Array)return J;let $=OQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.round(J*$)}class d0{static{this.prototype.isVector2=!0}constructor(J=0,Q=0){this.x=J,this.y=Q}get width(){return this.x}set width(J){this.x=J}get height(){return this.y}set height(J){this.y=J}set(J,Q){return this.x=J,this.y=Q,this}setScalar(J){return this.x=J,this.y=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;default:throw Error("THREE.Vector2: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;default:throw Error("THREE.Vector2: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y)}copy(J){return this.x=J.x,this.y=J.y,this}add(J){return this.x+=J.x,this.y+=J.y,this}addScalar(J){return this.x+=J,this.y+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this}subScalar(J){return this.x-=J,this.y-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this}multiply(J){return this.x*=J.x,this.y*=J.y,this}multiplyScalar(J){return this.x*=J,this.y*=J,this}divide(J){return this.x/=J.x,this.y/=J.y,this}divideScalar(J){return this.multiplyScalar(1/J)}applyMatrix3(J){let Q=this.x,$=this.y,Z=J.elements;return this.x=Z[0]*Q+Z[3]*$+Z[6],this.y=Z[1]*Q+Z[4]*$+Z[7],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this}clamp(J,Q){return this.x=l0(this.x,J.x,Q.x),this.y=l0(this.y,J.y,Q.y),this}clampScalar(J,Q){return this.x=l0(this.x,J,Q),this.y=l0(this.y,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(l0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(J){return this.x*J.x+this.y*J.y}cross(J){return this.x*J.y-this.y*J.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(l0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y;return Q*Q+$*$}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this}equals(J){return J.x===this.x&&J.y===this.y}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this}rotateAround(J,Q){let $=Math.cos(Q),Z=Math.sin(Q),W=this.x-J.x,K=this.y-J.y;return this.x=W*$-K*Z+J.x,this.y=W*Z+K*$+J.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class k9{constructor(J=0,Q=0,$=0,Z=1){this.isQuaternion=!0,this._x=J,this._y=Q,this._z=$,this._w=Z}static slerpFlat(J,Q,$,Z,W,K,H){let Y=$[Z+0],X=$[Z+1],U=$[Z+2],E=$[Z+3],q=W[K+0],N=W[K+1],M=W[K+2],k=W[K+3];if(E!==k||Y!==q||X!==N||U!==M){let B=Y*q+X*N+U*M+E*k;if(B<0)q=-q,N=-N,M=-M,k=-k,B=-B;let F=1-H;if(B<0.9995){let D=Math.acos(B),z=Math.sin(D);F=Math.sin(F*D)/z,H=Math.sin(H*D)/z,Y=Y*F+q*H,X=X*F+N*H,U=U*F+M*H,E=E*F+k*H}else{Y=Y*F+q*H,X=X*F+N*H,U=U*F+M*H,E=E*F+k*H;let D=1/Math.sqrt(Y*Y+X*X+U*U+E*E);Y*=D,X*=D,U*=D,E*=D}}J[Q]=Y,J[Q+1]=X,J[Q+2]=U,J[Q+3]=E}static multiplyQuaternionsFlat(J,Q,$,Z,W,K){let H=$[Z],Y=$[Z+1],X=$[Z+2],U=$[Z+3],E=W[K],q=W[K+1],N=W[K+2],M=W[K+3];return J[Q]=H*M+U*E+Y*N-X*q,J[Q+1]=Y*M+U*q+X*E-H*N,J[Q+2]=X*M+U*N+H*q-Y*E,J[Q+3]=U*M-H*E-Y*q-X*N,J}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get w(){return this._w}set w(J){this._w=J,this._onChangeCallback()}set(J,Q,$,Z){return this._x=J,this._y=Q,this._z=$,this._w=Z,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(J){return this._x=J.x,this._y=J.y,this._z=J.z,this._w=J.w,this._onChangeCallback(),this}setFromEuler(J,Q=!0){let{_x:$,_y:Z,_z:W,_order:K}=J,H=Math.cos,Y=Math.sin,X=H($/2),U=H(Z/2),E=H(W/2),q=Y($/2),N=Y(Z/2),M=Y(W/2);switch(K){case"XYZ":this._x=q*U*E+X*N*M,this._y=X*N*E-q*U*M,this._z=X*U*M+q*N*E,this._w=X*U*E-q*N*M;break;case"YXZ":this._x=q*U*E+X*N*M,this._y=X*N*E-q*U*M,this._z=X*U*M-q*N*E,this._w=X*U*E+q*N*M;break;case"ZXY":this._x=q*U*E-X*N*M,this._y=X*N*E+q*U*M,this._z=X*U*M+q*N*E,this._w=X*U*E-q*N*M;break;case"ZYX":this._x=q*U*E-X*N*M,this._y=X*N*E+q*U*M,this._z=X*U*M-q*N*E,this._w=X*U*E+q*N*M;break;case"YZX":this._x=q*U*E+X*N*M,this._y=X*N*E+q*U*M,this._z=X*U*M-q*N*E,this._w=X*U*E-q*N*M;break;case"XZY":this._x=q*U*E-X*N*M,this._y=X*N*E-q*U*M,this._z=X*U*M+q*N*E,this._w=X*U*E+q*N*M;break;default:S0("Quaternion: .setFromEuler() encountered an unknown order: "+K)}if(Q===!0)this._onChangeCallback();return this}setFromAxisAngle(J,Q){let $=Q/2,Z=Math.sin($);return this._x=J.x*Z,this._y=J.y*Z,this._z=J.z*Z,this._w=Math.cos($),this._onChangeCallback(),this}setFromRotationMatrix(J){let Q=J.elements,$=Q[0],Z=Q[4],W=Q[8],K=Q[1],H=Q[5],Y=Q[9],X=Q[2],U=Q[6],E=Q[10],q=$+H+E;if(q>0){let N=0.5/Math.sqrt(q+1);this._w=0.25/N,this._x=(U-Y)*N,this._y=(W-X)*N,this._z=(K-Z)*N}else if($>H&&$>E){let N=2*Math.sqrt(1+$-H-E);this._w=(U-Y)/N,this._x=0.25*N,this._y=(Z+K)/N,this._z=(W+X)/N}else if(H>E){let N=2*Math.sqrt(1+H-$-E);this._w=(W-X)/N,this._x=(Z+K)/N,this._y=0.25*N,this._z=(Y+U)/N}else{let N=2*Math.sqrt(1+E-$-H);this._w=(K-Z)/N,this._x=(W+X)/N,this._y=(Y+U)/N,this._z=0.25*N}return this._onChangeCallback(),this}setFromUnitVectors(J,Q){let $=J.dot(Q)+1;if($<0.00000001)if($=0,Math.abs(J.x)>Math.abs(J.z))this._x=-J.y,this._y=J.x,this._z=0,this._w=$;else this._x=0,this._y=-J.z,this._z=J.y,this._w=$;else this._x=J.y*Q.z-J.z*Q.y,this._y=J.z*Q.x-J.x*Q.z,this._z=J.x*Q.y-J.y*Q.x,this._w=$;return this.normalize()}angleTo(J){return 2*Math.acos(Math.abs(l0(this.dot(J),-1,1)))}rotateTowards(J,Q){let $=this.angleTo(J);if($===0)return this;let Z=Math.min(1,Q/$);return this.slerp(J,Z),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(J){return this._x*J._x+this._y*J._y+this._z*J._z+this._w*J._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let J=this.length();if(J===0)this._x=0,this._y=0,this._z=0,this._w=1;else J=1/J,this._x=this._x*J,this._y=this._y*J,this._z=this._z*J,this._w=this._w*J;return this._onChangeCallback(),this}multiply(J){return this.multiplyQuaternions(this,J)}premultiply(J){return this.multiplyQuaternions(J,this)}multiplyQuaternions(J,Q){let{_x:$,_y:Z,_z:W,_w:K}=J,H=Q._x,Y=Q._y,X=Q._z,U=Q._w;return this._x=$*U+K*H+Z*X-W*Y,this._y=Z*U+K*Y+W*H-$*X,this._z=W*U+K*X+$*Y-Z*H,this._w=K*U-$*H-Z*Y-W*X,this._onChangeCallback(),this}slerp(J,Q){let{_x:$,_y:Z,_z:W,_w:K}=J,H=this.dot(J);if(H<0)$=-$,Z=-Z,W=-W,K=-K,H=-H;let Y=1-Q;if(H<0.9995){let X=Math.acos(H),U=Math.sin(X);Y=Math.sin(Y*X)/U,Q=Math.sin(Q*X)/U,this._x=this._x*Y+$*Q,this._y=this._y*Y+Z*Q,this._z=this._z*Y+W*Q,this._w=this._w*Y+K*Q,this._onChangeCallback()}else this._x=this._x*Y+$*Q,this._y=this._y*Y+Z*Q,this._z=this._z*Y+W*Q,this._w=this._w*Y+K*Q,this.normalize();return this}slerpQuaternions(J,Q,$){return this.copy(J).slerp(Q,$)}random(){let J=2*Math.PI*Math.random(),Q=2*Math.PI*Math.random(),$=Math.random(),Z=Math.sqrt(1-$),W=Math.sqrt($);return this.set(Z*Math.sin(J),Z*Math.cos(J),W*Math.sin(Q),W*Math.cos(Q))}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._w===this._w}fromArray(J,Q=0){return this._x=J[Q],this._y=J[Q+1],this._z=J[Q+2],this._w=J[Q+3],this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._w,J}fromBufferAttribute(J,Q){return this._x=J.getX(Q),this._y=J.getY(Q),this._z=J.getZ(Q),this._w=J.getW(Q),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class m{static{this.prototype.isVector3=!0}constructor(J=0,Q=0,$=0){this.x=J,this.y=Q,this.z=$}set(J,Q,$){if($===void 0)$=this.z;return this.x=J,this.y=Q,this.z=$,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;default:throw Error("THREE.Vector3: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error("THREE.Vector3: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this}multiplyVectors(J,Q){return this.x=J.x*Q.x,this.y=J.y*Q.y,this.z=J.z*Q.z,this}applyEuler(J){return this.applyQuaternion(Z$.setFromEuler(J))}applyAxisAngle(J,Q){return this.applyQuaternion(Z$.setFromAxisAngle(J,Q))}applyMatrix3(J){let Q=this.x,$=this.y,Z=this.z,W=J.elements;return this.x=W[0]*Q+W[3]*$+W[6]*Z,this.y=W[1]*Q+W[4]*$+W[7]*Z,this.z=W[2]*Q+W[5]*$+W[8]*Z,this}applyNormalMatrix(J){return this.applyMatrix3(J).normalize()}applyMatrix4(J){let Q=this.x,$=this.y,Z=this.z,W=J.elements,K=1/(W[3]*Q+W[7]*$+W[11]*Z+W[15]);return this.x=(W[0]*Q+W[4]*$+W[8]*Z+W[12])*K,this.y=(W[1]*Q+W[5]*$+W[9]*Z+W[13])*K,this.z=(W[2]*Q+W[6]*$+W[10]*Z+W[14])*K,this}applyQuaternion(J){let Q=this.x,$=this.y,Z=this.z,W=J.x,K=J.y,H=J.z,Y=J.w,X=2*(K*Z-H*$),U=2*(H*Q-W*Z),E=2*(W*$-K*Q);return this.x=Q+Y*X+K*E-H*U,this.y=$+Y*U+H*X-W*E,this.z=Z+Y*E+W*U-K*X,this}project(J){return this.applyMatrix4(J.matrixWorldInverse).applyMatrix4(J.projectionMatrix)}unproject(J){return this.applyMatrix4(J.projectionMatrixInverse).applyMatrix4(J.matrixWorld)}transformDirection(J){let Q=this.x,$=this.y,Z=this.z,W=J.elements;return this.x=W[0]*Q+W[4]*$+W[8]*Z,this.y=W[1]*Q+W[5]*$+W[9]*Z,this.z=W[2]*Q+W[6]*$+W[10]*Z,this.normalize()}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this}divideScalar(J){return this.multiplyScalar(1/J)}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this}clamp(J,Q){return this.x=l0(this.x,J.x,Q.x),this.y=l0(this.y,J.y,Q.y),this.z=l0(this.z,J.z,Q.z),this}clampScalar(J,Q){return this.x=l0(this.x,J,Q),this.y=l0(this.y,J,Q),this.z=l0(this.z,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(l0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this}cross(J){return this.crossVectors(this,J)}crossVectors(J,Q){let{x:$,y:Z,z:W}=J,K=Q.x,H=Q.y,Y=Q.z;return this.x=Z*Y-W*H,this.y=W*K-$*Y,this.z=$*H-Z*K,this}projectOnVector(J){let Q=J.lengthSq();if(Q===0)return this.set(0,0,0);let $=J.dot(this)/Q;return this.copy(J).multiplyScalar($)}projectOnPlane(J){return c7.copy(this).projectOnVector(J),this.sub(c7)}reflect(J){return this.sub(c7.copy(J).multiplyScalar(2*this.dot(J)))}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(l0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y,Z=this.z-J.z;return Q*Q+$*$+Z*Z}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)+Math.abs(this.z-J.z)}setFromSpherical(J){return this.setFromSphericalCoords(J.radius,J.phi,J.theta)}setFromSphericalCoords(J,Q,$){let Z=Math.sin(Q)*J;return this.x=Z*Math.sin($),this.y=Math.cos(Q)*J,this.z=Z*Math.cos($),this}setFromCylindrical(J){return this.setFromCylindricalCoords(J.radius,J.theta,J.y)}setFromCylindricalCoords(J,Q,$){return this.x=J*Math.sin(Q),this.y=$,this.z=J*Math.cos(Q),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this}setFromMatrixScale(J){let Q=this.setFromMatrixColumn(J,0).length(),$=this.setFromMatrixColumn(J,1).length(),Z=this.setFromMatrixColumn(J,2).length();return this.x=Q,this.y=$,this.z=Z,this}setFromMatrixColumn(J,Q){return this.fromArray(J.elements,Q*4)}setFromMatrix3Column(J,Q){return this.fromArray(J.elements,Q*3)}setFromEuler(J){return this.x=J._x,this.y=J._y,this.z=J._z,this}setFromColor(J){return this.x=J.r,this.y=J.g,this.z=J.b,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let J=Math.random()*Math.PI*2,Q=Math.random()*2-1,$=Math.sqrt(1-Q*Q);return this.x=$*Math.cos(J),this.y=Q,this.z=$*Math.sin(J),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}var c7=new m,Z$=new k9;class j0{static{this.prototype.isMatrix3=!0}constructor(J,Q,$,Z,W,K,H,Y,X){if(this.elements=[1,0,0,0,1,0,0,0,1],J!==void 0)this.set(J,Q,$,Z,W,K,H,Y,X)}set(J,Q,$,Z,W,K,H,Y,X){let U=this.elements;return U[0]=J,U[1]=Z,U[2]=H,U[3]=Q,U[4]=W,U[5]=Y,U[6]=$,U[7]=K,U[8]=X,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],this}extractBasis(J,Q,$){return J.setFromMatrix3Column(this,0),Q.setFromMatrix3Column(this,1),$.setFromMatrix3Column(this,2),this}setFromMatrix4(J){let Q=J.elements;return this.set(Q[0],Q[4],Q[8],Q[1],Q[5],Q[9],Q[2],Q[6],Q[10]),this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,Z=Q.elements,W=this.elements,K=$[0],H=$[3],Y=$[6],X=$[1],U=$[4],E=$[7],q=$[2],N=$[5],M=$[8],k=Z[0],B=Z[3],F=Z[6],D=Z[1],z=Z[4],w=Z[7],I=Z[2],P=Z[5],A=Z[8];return W[0]=K*k+H*D+Y*I,W[3]=K*B+H*z+Y*P,W[6]=K*F+H*w+Y*A,W[1]=X*k+U*D+E*I,W[4]=X*B+U*z+E*P,W[7]=X*F+U*w+E*A,W[2]=q*k+N*D+M*I,W[5]=q*B+N*z+M*P,W[8]=q*F+N*w+M*A,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[3]*=J,Q[6]*=J,Q[1]*=J,Q[4]*=J,Q[7]*=J,Q[2]*=J,Q[5]*=J,Q[8]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],W=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8];return Q*K*U-Q*H*X-$*W*U+$*H*Y+Z*W*X-Z*K*Y}invert(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],W=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],E=U*K-H*X,q=H*Y-U*W,N=X*W-K*Y,M=Q*E+$*q+Z*N;if(M===0)return this.set(0,0,0,0,0,0,0,0,0);let k=1/M;return J[0]=E*k,J[1]=(Z*X-U*$)*k,J[2]=(H*$-Z*K)*k,J[3]=q*k,J[4]=(U*Q-Z*Y)*k,J[5]=(Z*W-H*Q)*k,J[6]=N*k,J[7]=($*Y-X*Q)*k,J[8]=(K*Q-$*W)*k,this}transpose(){let J,Q=this.elements;return J=Q[1],Q[1]=Q[3],Q[3]=J,J=Q[2],Q[2]=Q[6],Q[6]=J,J=Q[5],Q[5]=Q[7],Q[7]=J,this}getNormalMatrix(J){return this.setFromMatrix4(J).invert().transpose()}transposeIntoArray(J){let Q=this.elements;return J[0]=Q[0],J[1]=Q[3],J[2]=Q[6],J[3]=Q[1],J[4]=Q[4],J[5]=Q[7],J[6]=Q[2],J[7]=Q[5],J[8]=Q[8],this}setUvTransform(J,Q,$,Z,W,K,H){let Y=Math.cos(W),X=Math.sin(W);return this.set($*Y,$*X,-$*(Y*K+X*H)+K+J,-Z*X,Z*Y,-Z*(-X*K+Y*H)+H+Q,0,0,1),this}scale(J,Q){return tJ("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(n7.makeScale(J,Q)),this}rotate(J){return tJ("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(n7.makeRotation(-J)),this}translate(J,Q){return tJ("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(n7.makeTranslation(J,Q)),this}makeTranslation(J,Q){if(J.isVector2)this.set(1,0,J.x,0,1,J.y,0,0,1);else this.set(1,0,J,0,1,Q,0,0,1);return this}makeRotation(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,$,Q,0,0,0,1),this}makeScale(J,Q){return this.set(J,0,0,0,Q,0,0,0,1),this}equals(J){let Q=this.elements,$=J.elements;for(let Z=0;Z<9;Z++)if(Q[Z]!==$[Z])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<9;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J}clone(){return new this.constructor().fromArray(this.elements)}}var n7=new j0,W$=new j0().set(0.4123908,0.3575843,0.1804808,0.212639,0.7151687,0.0721923,0.0193308,0.1191948,0.9505322),K$=new j0().set(3.2409699,-1.5373832,-0.4986108,-0.9692436,1.8759675,0.0415551,0.0556301,-0.203977,1.0569715);function SW(){let J={enabled:!0,workingColorSpace:"srgb-linear",spaces:{},convert:function(W,K,H){if(this.enabled===!1||K===H||!K||!H)return W;if(this.spaces[K].transfer==="srgb")W.r=F9(W.r),W.g=F9(W.g),W.b=F9(W.b);if(this.spaces[K].primaries!==this.spaces[H].primaries)W.applyMatrix3(this.spaces[K].toXYZ),W.applyMatrix3(this.spaces[H].fromXYZ);if(this.spaces[H].transfer==="srgb")W.r=U8(W.r),W.g=U8(W.g),W.b=U8(W.b);return W},workingToColorSpace:function(W,K){return this.convert(W,this.workingColorSpace,K)},colorSpaceToWorking:function(W,K){return this.convert(W,K,this.workingColorSpace)},getPrimaries:function(W){return this.spaces[W].primaries},getTransfer:function(W){if(W==="")return"linear";return this.spaces[W].transfer},getToneMappingMode:function(W){return this.spaces[W].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(W,K=this.workingColorSpace){return W.fromArray(this.spaces[K].luminanceCoefficients)},define:function(W){Object.assign(this.spaces,W)},_getMatrix:function(W,K,H){return W.copy(this.spaces[H].fromXYZ).multiply(this.spaces[K].toXYZ)},_getDrawingBufferColorSpace:function(W){return this.spaces[W].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(W=this.workingColorSpace){return this.spaces[W].workingColorSpaceConfig.unpackColorSpace}},Q=[0.64,0.33,0.3,0.6,0.15,0.06],$=[0.2126,0.7152,0.0722],Z=[0.3127,0.329];return J.define({["srgb-linear"]:{primaries:Q,whitePoint:Z,transfer:"linear",toXYZ:W$,fromXYZ:K$,luminanceCoefficients:$,workingColorSpaceConfig:{unpackColorSpace:"srgb"},outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}},["srgb"]:{primaries:Q,whitePoint:Z,transfer:"srgb",toXYZ:W$,fromXYZ:K$,luminanceCoefficients:$,outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}}}),J}var m0=SW();function F9(J){return J<0.04045?J*0.0773993808:Math.pow(J*0.9478672986+0.0521327014,2.4)}function U8(J){return J<0.0031308?J*12.92:1.055*Math.pow(J,0.41666)-0.055}var o9;class RQ{static getDataURL(J,Q="image/png"){if(/^data:/i.test(J.src))return J.src;if(typeof HTMLCanvasElement>"u")return J.src;let $;if(J instanceof HTMLCanvasElement)$=J;else{if(o9===void 0)o9=_8("canvas");o9.width=J.width,o9.height=J.height;let Z=o9.getContext("2d");if(J instanceof ImageData)Z.putImageData(J,0,0);else Z.drawImage(J,0,0,J.width,J.height);$=o9}return $.toDataURL(Q)}static sRGBToLinear(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap){let Q=_8("canvas");Q.width=J.width,Q.height=J.height;let $=Q.getContext("2d");$.drawImage(J,0,0,J.width,J.height);let Z=$.getImageData(0,0,J.width,J.height),W=Z.data;for(let K=0;K<W.length;K++)W[K]=F9(W[K]/255)*255;return $.putImageData(Z,0,0),Q}else if(J.data){let Q=J.data.slice(0);for(let $=0;$<Q.length;$++)if(Q instanceof Uint8Array||Q instanceof Uint8ClampedArray)Q[$]=Math.floor(F9(Q[$]/255)*255);else Q[$]=F9(Q[$]);return{data:Q,width:J.width,height:J.height}}else return S0("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),J}}var jW=0;class y8{constructor(J=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:jW++}),this.uuid=j8(),this.data=J,this.dataReady=!0,this.version=0}getSize(J){let Q=this.data;if(typeof HTMLVideoElement<"u"&&Q instanceof HTMLVideoElement)J.set(Q.videoWidth,Q.videoHeight,0);else if(typeof VideoFrame<"u"&&Q instanceof VideoFrame)J.set(Q.displayWidth,Q.displayHeight,0);else if(Q!==null)J.set(Q.width||0,Q.height||0,Q.depth||0);else J.set(0,0,0);return J}set needsUpdate(J){if(J===!0)this.version++}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.images[this.uuid]!==void 0)return J.images[this.uuid];let $={uuid:this.uuid,url:""},Z=this.data;if(Z!==null){let W;if(Array.isArray(Z)){W=[];for(let K=0,H=Z.length;K<H;K++)if(Z[K].isDataTexture)W.push(s7(Z[K].image));else W.push(s7(Z[K]))}else W=s7(Z);$.url=W}if(!Q)J.images[this.uuid]=$;return $}}function s7(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap)return RQ.getDataURL(J);else if(J.data)return{data:Array.from(J.data),width:J.width,height:J.height,type:J.data.constructor.name};else return S0("Texture: Unable to serialize Texture."),{}}var yW=0,i7=new m;class zJ extends M9{constructor(J=zJ.DEFAULT_IMAGE,Q=zJ.DEFAULT_MAPPING,$=1001,Z=1001,W=1006,K=1008,H=1023,Y=1009,X=zJ.DEFAULT_ANISOTROPY,U=""){super();this.isTexture=!0,Object.defineProperty(this,"id",{value:yW++}),this.uuid=j8(),this.name="",this.source=new y8(J),this.mipmaps=[],this.mapping=Q,this.channel=0,this.wrapS=$,this.wrapT=Z,this.magFilter=W,this.minFilter=K,this.anisotropy=X,this.format=H,this.internalFormat=null,this.type=Y,this.offset=new d0(0,0),this.repeat=new d0(1,1),this.center=new d0(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new j0,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=U,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=J&&J.depth&&J.depth>1?!0:!1,this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(i7).x}get height(){return this.source.getSize(i7).y}get depth(){return this.source.getSize(i7).z}get image(){return this.source.data}set image(J){this.source.data=J}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(J){return this.name=J.name,this.source=J.source,this.mipmaps=J.mipmaps.slice(0),this.mapping=J.mapping,this.channel=J.channel,this.wrapS=J.wrapS,this.wrapT=J.wrapT,this.magFilter=J.magFilter,this.minFilter=J.minFilter,this.anisotropy=J.anisotropy,this.format=J.format,this.internalFormat=J.internalFormat,this.type=J.type,this.normalized=J.normalized,this.offset.copy(J.offset),this.repeat.copy(J.repeat),this.center.copy(J.center),this.rotation=J.rotation,this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrix.copy(J.matrix),this.generateMipmaps=J.generateMipmaps,this.mipmapsAutoUpdate=J.mipmapsAutoUpdate,this.premultiplyAlpha=J.premultiplyAlpha,this.flipY=J.flipY,this.unpackAlignment=J.unpackAlignment,this.colorSpace=J.colorSpace,this.renderTarget=J.renderTarget,this.isRenderTargetTexture=J.isRenderTargetTexture,this.isPMREMTexture=J.isPMREMTexture,this.isArrayTexture=J.isArrayTexture,this.userData=JSON.parse(JSON.stringify(J.userData)),this.needsUpdate=!0,this}setValues(J){for(let Q in J){let $=J[Q];if($===void 0){S0(`Texture.setValues(): parameter '${Q}' has value of undefined.`);continue}let Z=this[Q];if(Z===void 0){S0(`Texture.setValues(): property '${Q}' does not exist.`);continue}if(Z&&$&&(Z.isVector2&&$.isVector2))Z.copy($);else if(Z&&$&&(Z.isVector3&&$.isVector3))Z.copy($);else if(Z&&$&&(Z.isMatrix3&&$.isMatrix3))Z.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.textures[this.uuid]!==void 0)return J.textures[this.uuid];let $={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(J).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};if(Object.keys(this.userData).length>0)$.userData=this.userData;if(!Q)J.textures[this.uuid]=$;return $}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(J){if(this.mapping!==300)return J;if(J.applyMatrix3(this.matrix),J.x<0||J.x>1)switch(this.wrapS){case 1000:J.x=J.x-Math.floor(J.x);break;case 1001:J.x=J.x<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.x)%2)===1)J.x=Math.ceil(J.x)-J.x;else J.x=J.x-Math.floor(J.x);break}if(J.y<0||J.y>1)switch(this.wrapT){case 1000:J.y=J.y-Math.floor(J.y);break;case 1001:J.y=J.y<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.y)%2)===1)J.y=Math.ceil(J.y)-J.y;else J.y=J.y-Math.floor(J.y);break}if(this.flipY)J.y=1-J.y;return J}set needsUpdate(J){if(J===!0)this.version++,this.source.needsUpdate=!0}set needsPMREMUpdate(J){if(J===!0)this.pmremVersion++}}zJ.DEFAULT_IMAGE=null;zJ.DEFAULT_MAPPING=300;zJ.DEFAULT_ANISOTROPY=1;class ZJ{static{this.prototype.isVector4=!0}constructor(J=0,Q=0,$=0,Z=1){this.x=J,this.y=Q,this.z=$,this.w=Z}get width(){return this.z}set width(J){this.z=J}get height(){return this.w}set height(J){this.w=J}set(J,Q,$,Z){return this.x=J,this.y=Q,this.z=$,this.w=Z,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this.w=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setW(J){return this.w=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;case 3:this.w=Q;break;default:throw Error("THREE.Vector4: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error("THREE.Vector4: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this.w=J.w!==void 0?J.w:1,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this.w+=J.w,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this.w+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this.w=J.w+Q.w,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this.w+=J.w*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this.w-=J.w,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this.w-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this.w=J.w-Q.w,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this.w*=J.w,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this.w*=J,this}applyMatrix4(J){let Q=this.x,$=this.y,Z=this.z,W=this.w,K=J.elements;return this.x=K[0]*Q+K[4]*$+K[8]*Z+K[12]*W,this.y=K[1]*Q+K[5]*$+K[9]*Z+K[13]*W,this.z=K[2]*Q+K[6]*$+K[10]*Z+K[14]*W,this.w=K[3]*Q+K[7]*$+K[11]*Z+K[15]*W,this}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this.w/=J.w,this}divideScalar(J){return this.multiplyScalar(1/J)}setAxisAngleFromQuaternion(J){let Q=l0(J.w,-1,1);this.w=2*Math.acos(Q);let $=Math.sqrt(1-Q*Q);if($<0.0001)this.x=1,this.y=0,this.z=0;else this.x=J.x/$,this.y=J.y/$,this.z=J.z/$;return this}setAxisAngleFromRotationMatrix(J){let Q,$,Z,W,K=0.01,H=0.1,Y=J.elements,X=Y[0],U=Y[4],E=Y[8],q=Y[1],N=Y[5],M=Y[9],k=Y[2],B=Y[6],F=Y[10];if(Math.abs(U-q)<0.01&&Math.abs(E-k)<0.01&&Math.abs(M-B)<0.01){if(Math.abs(U+q)<0.1&&Math.abs(E+k)<0.1&&Math.abs(M+B)<0.1&&Math.abs(X+N+F-3)<0.1)return this.set(1,0,0,0),this;Q=Math.PI;let z=(X+1)/2,w=(N+1)/2,I=(F+1)/2,P=(U+q)/4,A=(E+k)/4,G=(M+B)/4;if(z>w&&z>I)if(z<0.01)$=0,Z=0.707106781,W=0.707106781;else $=Math.sqrt(z),Z=P/$,W=A/$;else if(w>I)if(w<0.01)$=0.707106781,Z=0,W=0.707106781;else Z=Math.sqrt(w),$=P/Z,W=G/Z;else if(I<0.01)$=0.707106781,Z=0.707106781,W=0;else W=Math.sqrt(I),$=A/W,Z=G/W;return this.set($,Z,W,Q),this}let D=Math.sqrt((B-M)*(B-M)+(E-k)*(E-k)+(q-U)*(q-U));if(Math.abs(D)<0.001)D=1;return this.x=(B-M)/D,this.y=(E-k)/D,this.z=(q-U)/D,this.w=Math.acos((X+N+F-1)/2),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this.w=Q[15],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this.w=Math.min(this.w,J.w),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this.w=Math.max(this.w,J.w),this}clamp(J,Q){return this.x=l0(this.x,J.x,Q.x),this.y=l0(this.y,J.y,Q.y),this.z=l0(this.z,J.z,Q.z),this.w=l0(this.w,J.w,Q.w),this}clampScalar(J,Q){return this.x=l0(this.x,J,Q),this.y=l0(this.y,J,Q),this.z=l0(this.z,J,Q),this.w=l0(this.w,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(l0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z+this.w*J.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this.w+=(J.w-this.w)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this.w=J.w+(Q.w-J.w)*$,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z&&J.w===this.w}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this.w=J[Q+3],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J[Q+3]=this.w,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this.w=J.getW(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class MQ extends M9{constructor(J=1,Q=1,$={}){super();$=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:1006,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},$),this.isRenderTarget=!0,this.width=J,this.height=Q,this.depth=$.depth,this.scissor=new ZJ(0,0,J,Q),this.scissorTest=!1,this.viewport=new ZJ(0,0,J,Q),this.textures=[];let Z=$.count;for(let W=0;W<Z;W++)this.textures[W]=new zJ({width:J,height:Q,depth:$.depth}),this.textures[W].isRenderTargetTexture=!0,this.textures[W].renderTarget=this;this._setTextureOptions($),this.depthBuffer=$.depthBuffer,this.stencilBuffer=$.stencilBuffer,this.resolveColorBuffer=$.resolveColorBuffer,this.resolveDepthBuffer=$.resolveDepthBuffer,this.resolveStencilBuffer=$.resolveStencilBuffer,this.storeMultisampledColorBuffer=$.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=$.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=$.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=$.depthTexture,this.samples=$.samples,this.multiview=$.multiview,this.useArrayDepthTexture=$.useArrayDepthTexture}_setTextureOptions(J={}){let Q={minFilter:1006,generateMipmaps:!1,flipY:!1,internalFormat:null};if(J.mapping!==void 0)Q.mapping=J.mapping;if(J.wrapS!==void 0)Q.wrapS=J.wrapS;if(J.wrapT!==void 0)Q.wrapT=J.wrapT;if(J.wrapR!==void 0)Q.wrapR=J.wrapR;if(J.magFilter!==void 0)Q.magFilter=J.magFilter;if(J.minFilter!==void 0)Q.minFilter=J.minFilter;if(J.format!==void 0)Q.format=J.format;if(J.type!==void 0)Q.type=J.type;if(J.anisotropy!==void 0)Q.anisotropy=J.anisotropy;if(J.colorSpace!==void 0)Q.colorSpace=J.colorSpace;if(J.flipY!==void 0)Q.flipY=J.flipY;if(J.generateMipmaps!==void 0)Q.generateMipmaps=J.generateMipmaps;if(J.mipmapsAutoUpdate!==void 0)Q.mipmapsAutoUpdate=J.mipmapsAutoUpdate;if(J.internalFormat!==void 0)Q.internalFormat=J.internalFormat;for(let $=0;$<this.textures.length;$++)this.textures[$].setValues(Q)}get texture(){return this.textures[0]}set texture(J){this.textures[0]=J}set depthTexture(J){if(this._depthTexture!==null&&this._depthTexture.renderTarget===this)this._depthTexture.renderTarget=null;if(J!==null&&J.renderTarget===null)J.renderTarget=this;this._depthTexture=J}get depthTexture(){return this._depthTexture}setSize(J,Q,$=1){if(this.width!==J||this.height!==Q||this.depth!==$){this.width=J,this.height=Q,this.depth=$;for(let W=0,K=this.textures.length;W<K;W++){let H=this.textures[W],Y=H.images?H.images[0]:H.image;if(Y.width=J,Y.height=Q,Y.depth=$,H.isData3DTexture!==!0)H.isArrayTexture=Y.depth>1}let Z=this._depthTexture;if(this.textures.length===0&&Z!==null&&Z.renderTarget===this)Z.image.width=J,Z.image.height=Q,Z.image.depth=$;this.dispose()}this.viewport.set(0,0,J,Q),this.scissor.set(0,0,J,Q)}clone(){return new this.constructor().copy(this)}copy(J){this.width=J.width,this.height=J.height,this.depth=J.depth,this.scissor.copy(J.scissor),this.scissorTest=J.scissorTest,this.viewport.copy(J.viewport),this.textures.length=0;for(let Q=0,$=J.textures.length;Q<$;Q++){this.textures[Q]=J.textures[Q].clone(),this.textures[Q].isRenderTargetTexture=!0,this.textures[Q].renderTarget=this;let Z=Object.assign({},J.textures[Q].image);this.textures[Q].source=new y8(Z)}if(this.depthBuffer=J.depthBuffer,this.stencilBuffer=J.stencilBuffer,this.resolveColorBuffer=J.resolveColorBuffer,this.resolveDepthBuffer=J.resolveDepthBuffer,this.resolveStencilBuffer=J.resolveStencilBuffer,this.storeMultisampledColorBuffer=J.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=J.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=J.storeMultisampledStencilBuffer,J.depthTexture!==null)if(J.depthTexture.renderTarget===J){let Q=J.depthTexture.clone();Q.renderTarget=null,this.depthTexture=Q}else this.depthTexture=J.depthTexture;else this.depthTexture=null;return this.samples=J.samples,this.multiview=J.multiview,this.useArrayDepthTexture=J.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class hJ extends MQ{constructor(J=1,Q=1,$={}){super(J,Q,$);this.isWebGLRenderTarget=!0}}class z7 extends zJ{constructor(J=null,Q=1,$=1,Z=1){super(null);this.isDataArrayTexture=!0,this.image={data:J,width:Q,height:$,depth:Z},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}addLayerUpdate(J){this.layerUpdates.add(J)}clearLayerUpdates(){this.layerUpdates.clear()}}class kQ extends zJ{constructor(J=null,Q=1,$=1,Z=1){super(null);this.isData3DTexture=!0,this.image={data:J,width:Q,height:$,depth:Z},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}}class KJ{static{this.prototype.isMatrix4=!0}constructor(J,Q,$,Z,W,K,H,Y,X,U,E,q,N,M,k,B){if(this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],J!==void 0)this.set(J,Q,$,Z,W,K,H,Y,X,U,E,q,N,M,k,B)}set(J,Q,$,Z,W,K,H,Y,X,U,E,q,N,M,k,B){let F=this.elements;return F[0]=J,F[4]=Q,F[8]=$,F[12]=Z,F[1]=W,F[5]=K,F[9]=H,F[13]=Y,F[2]=X,F[6]=U,F[10]=E,F[14]=q,F[3]=N,F[7]=M,F[11]=k,F[15]=B,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new KJ().fromArray(this.elements)}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],Q[9]=$[9],Q[10]=$[10],Q[11]=$[11],Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],Q[15]=$[15],this}copyPosition(J){let Q=this.elements,$=J.elements;return Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],this}setFromMatrix3(J){let Q=J.elements;return this.set(Q[0],Q[3],Q[6],0,Q[1],Q[4],Q[7],0,Q[2],Q[5],Q[8],0,0,0,0,1),this}extractBasis(J,Q,$){if(this.determinantAffine()===0)return J.set(1,0,0),Q.set(0,1,0),$.set(0,0,1),this;return J.setFromMatrixColumn(this,0),Q.setFromMatrixColumn(this,1),$.setFromMatrixColumn(this,2),this}makeBasis(J,Q,$){return this.set(J.x,Q.x,$.x,0,J.y,Q.y,$.y,0,J.z,Q.z,$.z,0,0,0,0,1),this}extractRotation(J){if(J.determinantAffine()===0)return this.identity();let Q=this.elements,$=J.elements,Z=1/a9.setFromMatrixColumn(J,0).length(),W=1/a9.setFromMatrixColumn(J,1).length(),K=1/a9.setFromMatrixColumn(J,2).length();return Q[0]=$[0]*Z,Q[1]=$[1]*Z,Q[2]=$[2]*Z,Q[3]=0,Q[4]=$[4]*W,Q[5]=$[5]*W,Q[6]=$[6]*W,Q[7]=0,Q[8]=$[8]*K,Q[9]=$[9]*K,Q[10]=$[10]*K,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromEuler(J){let Q=this.elements,$=J.x,Z=J.y,W=J.z,K=Math.cos($),H=Math.sin($),Y=Math.cos(Z),X=Math.sin(Z),U=Math.cos(W),E=Math.sin(W);if(J.order==="XYZ"){let q=K*U,N=K*E,M=H*U,k=H*E;Q[0]=Y*U,Q[4]=-Y*E,Q[8]=X,Q[1]=N+M*X,Q[5]=q-k*X,Q[9]=-H*Y,Q[2]=k-q*X,Q[6]=M+N*X,Q[10]=K*Y}else if(J.order==="YXZ"){let q=Y*U,N=Y*E,M=X*U,k=X*E;Q[0]=q+k*H,Q[4]=M*H-N,Q[8]=K*X,Q[1]=K*E,Q[5]=K*U,Q[9]=-H,Q[2]=N*H-M,Q[6]=k+q*H,Q[10]=K*Y}else if(J.order==="ZXY"){let q=Y*U,N=Y*E,M=X*U,k=X*E;Q[0]=q-k*H,Q[4]=-K*E,Q[8]=M+N*H,Q[1]=N+M*H,Q[5]=K*U,Q[9]=k-q*H,Q[2]=-K*X,Q[6]=H,Q[10]=K*Y}else if(J.order==="ZYX"){let q=K*U,N=K*E,M=H*U,k=H*E;Q[0]=Y*U,Q[4]=M*X-N,Q[8]=q*X+k,Q[1]=Y*E,Q[5]=k*X+q,Q[9]=N*X-M,Q[2]=-X,Q[6]=H*Y,Q[10]=K*Y}else if(J.order==="YZX"){let q=K*Y,N=K*X,M=H*Y,k=H*X;Q[0]=Y*U,Q[4]=k-q*E,Q[8]=M*E+N,Q[1]=E,Q[5]=K*U,Q[9]=-H*U,Q[2]=-X*U,Q[6]=N*E+M,Q[10]=q-k*E}else if(J.order==="XZY"){let q=K*Y,N=K*X,M=H*Y,k=H*X;Q[0]=Y*U,Q[4]=-E,Q[8]=X*U,Q[1]=q*E+k,Q[5]=K*U,Q[9]=N*E-M,Q[2]=M*E-N,Q[6]=H*U,Q[10]=k*E+q}return Q[3]=0,Q[7]=0,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromQuaternion(J){return this.compose(vW,J,fW)}lookAt(J,Q,$){let Z=this.elements;if(CJ.subVectors(J,Q),CJ.lengthSq()===0)CJ.z=1;if(CJ.normalize(),V9.crossVectors($,CJ),V9.lengthSq()===0){if(Math.abs($.z)===1)CJ.x+=0.0001;else CJ.z+=0.0001;CJ.normalize(),V9.crossVectors($,CJ)}return V9.normalize(),l8.crossVectors(CJ,V9),Z[0]=V9.x,Z[4]=l8.x,Z[8]=CJ.x,Z[1]=V9.y,Z[5]=l8.y,Z[9]=CJ.y,Z[2]=V9.z,Z[6]=l8.z,Z[10]=CJ.z,this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,Z=Q.elements,W=this.elements,K=$[0],H=$[4],Y=$[8],X=$[12],U=$[1],E=$[5],q=$[9],N=$[13],M=$[2],k=$[6],B=$[10],F=$[14],D=$[3],z=$[7],w=$[11],I=$[15],P=Z[0],A=Z[4],G=Z[8],L=Z[12],T=Z[1],g=Z[5],j=Z[9],l=Z[13],h=Z[2],f=Z[6],s=Z[10],t=Z[14],b=Z[3],J0=Z[7],c=Z[11],r=Z[15];return W[0]=K*P+H*T+Y*h+X*b,W[4]=K*A+H*g+Y*f+X*J0,W[8]=K*G+H*j+Y*s+X*c,W[12]=K*L+H*l+Y*t+X*r,W[1]=U*P+E*T+q*h+N*b,W[5]=U*A+E*g+q*f+N*J0,W[9]=U*G+E*j+q*s+N*c,W[13]=U*L+E*l+q*t+N*r,W[2]=M*P+k*T+B*h+F*b,W[6]=M*A+k*g+B*f+F*J0,W[10]=M*G+k*j+B*s+F*c,W[14]=M*L+k*l+B*t+F*r,W[3]=D*P+z*T+w*h+I*b,W[7]=D*A+z*g+w*f+I*J0,W[11]=D*G+z*j+w*s+I*c,W[15]=D*L+z*l+w*t+I*r,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[4]*=J,Q[8]*=J,Q[12]*=J,Q[1]*=J,Q[5]*=J,Q[9]*=J,Q[13]*=J,Q[2]*=J,Q[6]*=J,Q[10]*=J,Q[14]*=J,Q[3]*=J,Q[7]*=J,Q[11]*=J,Q[15]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[4],Z=J[8],W=J[12],K=J[1],H=J[5],Y=J[9],X=J[13],U=J[2],E=J[6],q=J[10],N=J[14],M=J[3],k=J[7],B=J[11],F=J[15],D=Y*N-X*q,z=H*N-X*E,w=H*q-Y*E,I=K*N-X*U,P=K*q-Y*U,A=K*E-H*U;return Q*(k*D-B*z+F*w)-$*(M*D-B*I+F*P)+Z*(M*z-k*I+F*A)-W*(M*w-k*P+B*A)}determinantAffine(){let J=this.elements,Q=J[0],$=J[4],Z=J[8],W=J[1],K=J[5],H=J[9],Y=J[2],X=J[6],U=J[10];return Q*(K*U-H*X)-$*(W*U-H*Y)+Z*(W*X-K*Y)}transpose(){let J=this.elements,Q;return Q=J[1],J[1]=J[4],J[4]=Q,Q=J[2],J[2]=J[8],J[8]=Q,Q=J[6],J[6]=J[9],J[9]=Q,Q=J[3],J[3]=J[12],J[12]=Q,Q=J[7],J[7]=J[13],J[13]=Q,Q=J[11],J[11]=J[14],J[14]=Q,this}setPosition(J,Q,$){let Z=this.elements;if(J.isVector3)Z[12]=J.x,Z[13]=J.y,Z[14]=J.z;else Z[12]=J,Z[13]=Q,Z[14]=$;return this}invert(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],W=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],E=J[9],q=J[10],N=J[11],M=J[12],k=J[13],B=J[14],F=J[15],D=Q*H-$*K,z=Q*Y-Z*K,w=Q*X-W*K,I=$*Y-Z*H,P=$*X-W*H,A=Z*X-W*Y,G=U*k-E*M,L=U*B-q*M,T=U*F-N*M,g=E*B-q*k,j=E*F-N*k,l=q*F-N*B,h=D*l-z*j+w*g+I*T-P*L+A*G;if(h===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let f=1/h;return J[0]=(H*l-Y*j+X*g)*f,J[1]=(Z*j-$*l-W*g)*f,J[2]=(k*A-B*P+F*I)*f,J[3]=(q*P-E*A-N*I)*f,J[4]=(Y*T-K*l-X*L)*f,J[5]=(Q*l-Z*T+W*L)*f,J[6]=(B*w-M*A-F*z)*f,J[7]=(U*A-q*w+N*z)*f,J[8]=(K*j-H*T+X*G)*f,J[9]=($*T-Q*j-W*G)*f,J[10]=(M*P-k*w+F*D)*f,J[11]=(E*w-U*P-N*D)*f,J[12]=(H*L-K*g-Y*G)*f,J[13]=(Q*g-$*L+Z*G)*f,J[14]=(k*z-M*I-B*D)*f,J[15]=(U*I-E*z+q*D)*f,this}scale(J){let Q=this.elements,$=J.x,Z=J.y,W=J.z;return Q[0]*=$,Q[4]*=Z,Q[8]*=W,Q[1]*=$,Q[5]*=Z,Q[9]*=W,Q[2]*=$,Q[6]*=Z,Q[10]*=W,Q[3]*=$,Q[7]*=Z,Q[11]*=W,this}getMaxScaleOnAxis(){let J=this.elements,Q=J[0]*J[0]+J[1]*J[1]+J[2]*J[2],$=J[4]*J[4]+J[5]*J[5]+J[6]*J[6],Z=J[8]*J[8]+J[9]*J[9]+J[10]*J[10];return Math.sqrt(Math.max(Q,$,Z))}makeTranslation(J,Q,$){if(J.isVector3)this.set(1,0,0,J.x,0,1,0,J.y,0,0,1,J.z,0,0,0,1);else this.set(1,0,0,J,0,1,0,Q,0,0,1,$,0,0,0,1);return this}makeRotationX(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(1,0,0,0,0,Q,-$,0,0,$,Q,0,0,0,0,1),this}makeRotationY(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,0,$,0,0,1,0,0,-$,0,Q,0,0,0,0,1),this}makeRotationZ(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,0,$,Q,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(J,Q){let $=Math.cos(Q),Z=Math.sin(Q),W=1-$,K=J.x,H=J.y,Y=J.z,X=W*K,U=W*H;return this.set(X*K+$,X*H-Z*Y,X*Y+Z*H,0,X*H+Z*Y,U*H+$,U*Y-Z*K,0,X*Y-Z*H,U*Y+Z*K,W*Y*Y+$,0,0,0,0,1),this}makeScale(J,Q,$){return this.set(J,0,0,0,0,Q,0,0,0,0,$,0,0,0,0,1),this}makeShear(J,Q,$,Z,W,K){return this.set(1,$,W,0,J,1,K,0,Q,Z,1,0,0,0,0,1),this}compose(J,Q,$){let Z=this.elements,W=Q._x,K=Q._y,H=Q._z,Y=Q._w,X=W+W,U=K+K,E=H+H,q=W*X,N=W*U,M=W*E,k=K*U,B=K*E,F=H*E,D=Y*X,z=Y*U,w=Y*E,I=$.x,P=$.y,A=$.z;return Z[0]=(1-(k+F))*I,Z[1]=(N+w)*I,Z[2]=(M-z)*I,Z[3]=0,Z[4]=(N-w)*P,Z[5]=(1-(q+F))*P,Z[6]=(B+D)*P,Z[7]=0,Z[8]=(M+z)*A,Z[9]=(B-D)*A,Z[10]=(1-(q+k))*A,Z[11]=0,Z[12]=J.x,Z[13]=J.y,Z[14]=J.z,Z[15]=1,this}decompose(J,Q,$){let Z=this.elements;J.x=Z[12],J.y=Z[13],J.z=Z[14];let W=this.determinantAffine();if(W===0)return $.set(1,1,1),Q.identity(),this;let K=a9.set(Z[0],Z[1],Z[2]).length(),H=a9.set(Z[4],Z[5],Z[6]).length(),Y=a9.set(Z[8],Z[9],Z[10]).length();if(W<0)K=-K;lJ.copy(this);let X=1/K,U=1/H,E=1/Y;return lJ.elements[0]*=X,lJ.elements[1]*=X,lJ.elements[2]*=X,lJ.elements[4]*=U,lJ.elements[5]*=U,lJ.elements[6]*=U,lJ.elements[8]*=E,lJ.elements[9]*=E,lJ.elements[10]*=E,Q.setFromRotationMatrix(lJ),$.x=K,$.y=H,$.z=Y,this}makePerspective(J,Q,$,Z,W,K,H=2000,Y=!1){let X=this.elements,U=2*W/(Q-J),E=2*W/($-Z),q=(Q+J)/(Q-J),N=($+Z)/($-Z),M,k;if(Y)M=W/(K-W),k=K*W/(K-W);else if(H===2000)M=-(K+W)/(K-W),k=-2*K*W/(K-W);else if(H===2001)M=-K/(K-W),k=-K*W/(K-W);else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=q,X[12]=0,X[1]=0,X[5]=E,X[9]=N,X[13]=0,X[2]=0,X[6]=0,X[10]=M,X[14]=k,X[3]=0,X[7]=0,X[11]=-1,X[15]=0,this}makeOrthographic(J,Q,$,Z,W,K,H=2000,Y=!1){let X=this.elements,U=2/(Q-J),E=2/($-Z),q=-(Q+J)/(Q-J),N=-($+Z)/($-Z),M,k;if(Y)M=1/(K-W),k=K/(K-W);else if(H===2000)M=-2/(K-W),k=-(K+W)/(K-W);else if(H===2001)M=-1/(K-W),k=-W/(K-W);else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=0,X[12]=q,X[1]=0,X[5]=E,X[9]=0,X[13]=N,X[2]=0,X[6]=0,X[10]=M,X[14]=k,X[3]=0,X[7]=0,X[11]=0,X[15]=1,this}equals(J){let Q=this.elements,$=J.elements;for(let Z=0;Z<16;Z++)if(Q[Z]!==$[Z])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<16;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J[Q+9]=$[9],J[Q+10]=$[10],J[Q+11]=$[11],J[Q+12]=$[12],J[Q+13]=$[13],J[Q+14]=$[14],J[Q+15]=$[15],J}}var a9=new m,lJ=new KJ,vW=new m(0,0,0),fW=new m(1,1,1),V9=new m,l8=new m,CJ=new m,H$=new KJ,Y$=new k9;class A9{constructor(J=0,Q=0,$=0,Z=A9.DEFAULT_ORDER){this.isEuler=!0,this._x=J,this._y=Q,this._z=$,this._order=Z}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get order(){return this._order}set order(J){this._order=J,this._onChangeCallback()}set(J,Q,$,Z=this._order){return this._x=J,this._y=Q,this._z=$,this._order=Z,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(J){return this._x=J._x,this._y=J._y,this._z=J._z,this._order=J._order,this._onChangeCallback(),this}setFromRotationMatrix(J,Q=this._order,$=!0){let Z=J.elements,W=Z[0],K=Z[4],H=Z[8],Y=Z[1],X=Z[5],U=Z[9],E=Z[2],q=Z[6],N=Z[10];switch(Q){case"XYZ":if(this._y=Math.asin(l0(H,-1,1)),Math.abs(H)<0.9999999)this._x=Math.atan2(-U,N),this._z=Math.atan2(-K,W);else this._x=Math.atan2(q,X),this._z=0;break;case"YXZ":if(this._x=Math.asin(-l0(U,-1,1)),Math.abs(U)<0.9999999)this._y=Math.atan2(H,N),this._z=Math.atan2(Y,X);else this._y=Math.atan2(-E,W),this._z=0;break;case"ZXY":if(this._x=Math.asin(l0(q,-1,1)),Math.abs(q)<0.9999999)this._y=Math.atan2(-E,N),this._z=Math.atan2(-K,X);else this._y=0,this._z=Math.atan2(Y,W);break;case"ZYX":if(this._y=Math.asin(-l0(E,-1,1)),Math.abs(E)<0.9999999)this._x=Math.atan2(q,N),this._z=Math.atan2(Y,W);else this._x=0,this._z=Math.atan2(-K,X);break;case"YZX":if(this._z=Math.asin(l0(Y,-1,1)),Math.abs(Y)<0.9999999)this._x=Math.atan2(-U,X),this._y=Math.atan2(-E,W);else this._x=0,this._y=Math.atan2(H,N);break;case"XZY":if(this._z=Math.asin(-l0(K,-1,1)),Math.abs(K)<0.9999999)this._x=Math.atan2(q,X),this._y=Math.atan2(H,W);else this._x=Math.atan2(-U,N),this._y=0;break;default:S0("Euler: .setFromRotationMatrix() encountered an unknown order: "+Q)}if(this._order=Q,$===!0)this._onChangeCallback();return this}setFromQuaternion(J,Q,$){return H$.makeRotationFromQuaternion(J),this.setFromRotationMatrix(H$,Q,$)}setFromVector3(J,Q=this._order){return this.set(J.x,J.y,J.z,Q)}reorder(J){return Y$.setFromEuler(this),this.setFromQuaternion(Y$,J)}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._order===this._order}fromArray(J){if(this._x=J[0],this._y=J[1],this._z=J[2],J[3]!==void 0)this._order=J[3];return this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._order,J}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}A9.DEFAULT_ORDER="XYZ";class I7{constructor(){this.mask=1}set(J){this.mask=(1<<J|0)>>>0}enable(J){this.mask|=1<<J|0}enableAll(){this.mask=-1}toggle(J){this.mask^=1<<J|0}disable(J){this.mask&=~(1<<J|0)}disableAll(){this.mask=0}test(J){return(this.mask&J.mask)!==0}isEnabled(J){return(this.mask&(1<<J|0))!==0}}var hW=0,X$=new m,r9=new k9,X9=new KJ,d8=new m,B8=new m,bW=new m,xW=new k9,U$=new m(1,0,0),G$=new m(0,1,0),N$=new m(0,0,1),E$={type:"added"},gW={type:"removed"},t9={type:"childadded",child:null},o7={type:"childremoved",child:null},a7=!0,r7=!0;class Z9 extends M9{constructor(){super();this.isObject3D=!0,Object.defineProperty(this,"id",{value:hW++}),this.uuid=j8(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Z9.DEFAULT_UP.clone();let J=new m,Q=new A9,$=new k9,Z=new m(1,1,1);function W(){$.setFromEuler(Q,!1)}function K(){Q.setFromQuaternion($,void 0,!1)}Q._onChange(W),$._onChange(K),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:J},rotation:{configurable:!0,enumerable:!0,value:Q},quaternion:{configurable:!0,enumerable:!0,value:$},scale:{configurable:!0,enumerable:!0,value:Z},modelViewMatrix:{value:new KJ},normalMatrix:{value:new j0}}),this.matrix=new KJ,this.matrixWorld=new KJ,this.matrixAutoUpdate=a7,this.matrixWorldAutoUpdate=r7,this.matrixWorldNeedsUpdate=!1,this.layers=new I7,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrix.premultiply(J),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null)this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(J){return this.quaternion.premultiply(J),this}setRotationFromAxisAngle(J,Q){this.quaternion.setFromAxisAngle(J,Q)}setRotationFromEuler(J){this.quaternion.setFromEuler(J,!0)}setRotationFromMatrix(J){this.quaternion.setFromRotationMatrix(J)}setRotationFromQuaternion(J){this.quaternion.copy(J)}rotateOnAxis(J,Q){return r9.setFromAxisAngle(J,Q),this.quaternion.multiply(r9),this}rotateOnWorldAxis(J,Q){return r9.setFromAxisAngle(J,Q),this.quaternion.premultiply(r9),this}rotateX(J){return this.rotateOnAxis(U$,J)}rotateY(J){return this.rotateOnAxis(G$,J)}rotateZ(J){return this.rotateOnAxis(N$,J)}translateOnAxis(J,Q){return X$.copy(J).applyQuaternion(this.quaternion),this.position.add(X$.multiplyScalar(Q)),this}translateX(J){return this.translateOnAxis(U$,J)}translateY(J){return this.translateOnAxis(G$,J)}translateZ(J){return this.translateOnAxis(N$,J)}localToWorld(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(this.matrixWorld)}worldToLocal(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(X9.copy(this.matrixWorld).invert())}lookAt(J,Q,$){if(J.isVector3)d8.copy(J);else d8.set(J,Q,$);let Z=this.parent;if(this.updateWorldMatrix(!0,!1),B8.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight)X9.lookAt(B8,d8,this.up);else X9.lookAt(d8,B8,this.up);if(this.quaternion.setFromRotationMatrix(X9),Z)X9.extractRotation(Z.matrixWorld),r9.setFromRotationMatrix(X9),this.quaternion.premultiply(r9.invert())}add(J){if(arguments.length>1){for(let Q=0;Q<arguments.length;Q++)this.add(arguments[Q]);return this}if(J===this)return w0("Object3D.add: object can't be added as a child of itself.",J),this;if(J&&J.isObject3D)J.removeFromParent(),J.parent=this,this.children.push(J),J.dispatchEvent(E$),t9.child=J,this.dispatchEvent(t9),t9.child=null;else w0("Object3D.add: object not an instance of THREE.Object3D.",J);return this}remove(J){if(arguments.length>1){for(let $=0;$<arguments.length;$++)this.remove(arguments[$]);return this}let Q=this.children.indexOf(J);if(Q!==-1)J.parent=null,this.children.splice(Q,1),J.dispatchEvent(gW),o7.child=J,this.dispatchEvent(o7),o7.child=null;return this}removeFromParent(){let J=this.parent;if(J!==null)J.remove(this);return this}clear(){return this.remove(...this.children)}attach(J){if(this.updateWorldMatrix(!0,!1),X9.copy(this.matrixWorld).invert(),J.parent!==null)J.parent.updateWorldMatrix(!0,!1),X9.multiply(J.parent.matrixWorld);return J.applyMatrix4(X9),J.removeFromParent(),J.parent=this,this.children.push(J),J.updateWorldMatrix(!1,!0),J.dispatchEvent(E$),t9.child=J,this.dispatchEvent(t9),t9.child=null,this}getObjectById(J){return this.getObjectByProperty("id",J)}getObjectByName(J){return this.getObjectByProperty("name",J)}getObjectByProperty(J,Q){if(this[J]===Q)return this;for(let $=0,Z=this.children.length;$<Z;$++){let K=this.children[$].getObjectByProperty(J,Q);if(K!==void 0)return K}return}getObjectsByProperty(J,Q,$=[]){if(this[J]===Q)$.push(this);let Z=this.children;for(let W=0,K=Z.length;W<K;W++)Z[W].getObjectsByProperty(J,Q,$);return $}getWorldPosition(J){return this.updateWorldMatrix(!0,!1),J.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(B8,J,bW),J}getWorldScale(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(B8,xW,J),J}getWorldDirection(J){this.updateWorldMatrix(!0,!1);let Q=this.matrixWorld.elements;return J.set(Q[8],Q[9],Q[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(J){J(this);let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].traverse(J)}traverseVisible(J){if(this.visible===!1)return;J(this);let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].traverseVisible(J)}traverseAncestors(J){let Q=this.parent;if(Q!==null)J(Q),Q.traverseAncestors(J)}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let J=this.pivot;if(J!==null){let{x:Q,y:$,z:Z}=J,W=this.matrix.elements;W[12]+=Q-W[0]*Q-W[4]*$-W[8]*Z,W[13]+=$-W[1]*Q-W[5]*$-W[9]*Z,W[14]+=Z-W[2]*Q-W[6]*$-W[10]*Z}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||J){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,J=!0}let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].updateMatrixWorld(J)}updateWorldMatrix(J,Q,$=!1){let Z=this.parent;if(J===!0&&Z!==null){if(Z.updateWorldMatrix(!0,!1)===!0)$=!0}if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||$){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,$=!0}if(Q===!0){let W=this.children;for(let K=0,H=W.length;K<H;K++)W[K].updateWorldMatrix(!1,!0,$)}return $}toJSON(J){let Q=J===void 0||typeof J==="string",$={};if(Q)J={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},$.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"};let Z={};if(Z.uuid=this.uuid,Z.type=this.type,Z.name=this.name,Z.castShadow=this.castShadow,Z.receiveShadow=this.receiveShadow,Z.visible=this.visible,Z.frustumCulled=this.frustumCulled,Z.renderOrder=this.renderOrder,Z.static=this.static,Z.matrixAutoUpdate=this.matrixAutoUpdate,Z.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0)Z.userData=this.userData;if(Z.layers=this.layers.mask,Z.matrix=this.matrix.toArray(),Z.up=this.up.toArray(),this.pivot!==null)Z.pivot=this.pivot.toArray();if(this.morphTargetDictionary!==void 0)Z.morphTargetDictionary=Object.assign({},this.morphTargetDictionary);if(this.morphTargetInfluences!==void 0)Z.morphTargetInfluences=this.morphTargetInfluences.slice();if(this.isMesh)Z.count=this.count;if(this.isInstancedMesh){if(Z.type="InstancedMesh",Z.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null)Z.instanceColor=this.instanceColor.toJSON();if(this.morphTexture!==null)Z.morphTexture=this.morphTexture.toJSON(J)}if(this.isBatchedMesh){if(Z.type="BatchedMesh",Z.perObjectFrustumCulled=this.perObjectFrustumCulled,Z.sortObjects=this.sortObjects,Z.drawRanges=this._drawRanges,Z.reservedRanges=this._reservedRanges,Z.geometryInfo=this._geometryInfo.map((H)=>({...H,boundingBox:H.boundingBox?H.boundingBox.toJSON():void 0,boundingSphere:H.boundingSphere?H.boundingSphere.toJSON():void 0})),Z.instanceInfo=this._instanceInfo.map((H)=>({...H})),Z.availableInstanceIds=this._availableInstanceIds.slice(),Z.availableGeometryIds=this._availableGeometryIds.slice(),Z.nextIndexStart=this._nextIndexStart,Z.nextVertexStart=this._nextVertexStart,Z.geometryCount=this._geometryCount,Z.maxInstanceCount=this._maxInstanceCount,Z.maxVertexCount=this._maxVertexCount,Z.maxIndexCount=this._maxIndexCount,Z.geometryInitialized=this._geometryInitialized,Z.matricesTexture=this._matricesTexture.toJSON(J),Z.indirectTexture=this._indirectTexture.toJSON(J),this._colorsTexture!==null)Z.colorsTexture=this._colorsTexture.toJSON(J);if(this.boundingSphere!==null)Z.boundingSphere=this.boundingSphere.toJSON();if(this.boundingBox!==null)Z.boundingBox=this.boundingBox.toJSON()}function W(H,Y){if(H[Y.uuid]===void 0)H[Y.uuid]=Y.toJSON(J);return Y.uuid}if(this.isScene){if(this.background){if(this.background.isColor)Z.background=this.background.toJSON();else if(this.background.isTexture)Z.background=this.background.toJSON(J).uuid}if(this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0)Z.environment=this.environment.toJSON(J).uuid}else if(this.isMesh||this.isLine||this.isPoints){Z.geometry=W(J.geometries,this.geometry);let H=this.geometry.parameters;if(H!==void 0&&H.shapes!==void 0){let Y=H.shapes;if(Array.isArray(Y))for(let X=0,U=Y.length;X<U;X++){let E=Y[X];W(J.shapes,E)}else W(J.shapes,Y)}}if(this.isSkinnedMesh){if(Z.bindMode=this.bindMode,Z.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0)W(J.skeletons,this.skeleton),Z.skeleton=this.skeleton.uuid}if(this.material!==void 0)if(Array.isArray(this.material)){let H=[];for(let Y=0,X=this.material.length;Y<X;Y++)H.push(W(J.materials,this.material[Y]));Z.material=H}else Z.material=W(J.materials,this.material);if(this.children.length>0){Z.children=[];for(let H=0;H<this.children.length;H++)Z.children.push(this.children[H].toJSON(J).object)}if(this.animations.length>0){Z.animations=[];for(let H=0;H<this.animations.length;H++){let Y=this.animations[H];Z.animations.push(W(J.animations,Y))}}if(Q){let H=K(J.geometries),Y=K(J.materials),X=K(J.textures),U=K(J.images),E=K(J.shapes),q=K(J.skeletons),N=K(J.animations),M=K(J.nodes);if(H.length>0)$.geometries=H;if(Y.length>0)$.materials=Y;if(X.length>0)$.textures=X;if(U.length>0)$.images=U;if(E.length>0)$.shapes=E;if(q.length>0)$.skeletons=q;if(N.length>0)$.animations=N;if(M.length>0)$.nodes=M}return $.object=Z,$;function K(H){let Y=[];for(let X in H){let U=H[X];delete U.metadata,Y.push(U)}return Y}}clone(J){return new this.constructor().copy(this,J)}copy(J,Q=!0){if(this.name=J.name,this.up.copy(J.up),this.position.copy(J.position),this.rotation.order=J.rotation.order,this.quaternion.copy(J.quaternion),this.scale.copy(J.scale),this.pivot=J.pivot!==null?J.pivot.clone():null,this.matrix.copy(J.matrix),this.matrixWorld.copy(J.matrixWorld),this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrixWorldAutoUpdate=J.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=J.matrixWorldNeedsUpdate,this.layers.mask=J.layers.mask,this.visible=J.visible,this.castShadow=J.castShadow,this.receiveShadow=J.receiveShadow,this.frustumCulled=J.frustumCulled,this.renderOrder=J.renderOrder,this.static=J.static,this.animations=J.animations.slice(),this.userData=JSON.parse(JSON.stringify(J.userData)),Q===!0)for(let $=0;$<J.children.length;$++){let Z=J.children[$];this.add(Z.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return tJ('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),a7}static set DEFAULT_MATRIX_AUTO_UPDATE(J){tJ('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),a7=J}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return tJ('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),r7}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(J){tJ('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),r7=J}}Z9.DEFAULT_UP=new m(0,1,0);class X8 extends Z9{constructor(){super();this.isGroup=!0,this.type="Group"}}var pW={type:"move"};class v8{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){if(this._hand===null)this._hand=new X8,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1};return this._hand}getTargetRaySpace(){if(this._targetRay===null)this._targetRay=new X8,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new m,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new m;return this._targetRay}getGripSpace(){if(this._grip===null)this._grip=new X8,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new m,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new m,this._grip.eventsEnabled=!1;return this._grip}dispatchEvent(J){if(this._targetRay!==null)this._targetRay.dispatchEvent(J);if(this._grip!==null)this._grip.dispatchEvent(J);if(this._hand!==null)this._hand.dispatchEvent(J);return this}connect(J){if(J&&J.hand){let Q=this._hand;if(Q)for(let $ of J.hand.values())this._getHandJoint(Q,$)}return this.dispatchEvent({type:"connected",data:J}),this}disconnect(J){if(this.dispatchEvent({type:"disconnected",data:J}),this._targetRay!==null)this._targetRay.visible=!1;if(this._grip!==null)this._grip.visible=!1;if(this._hand!==null)this._hand.visible=!1;return this}update(J,Q,$){let Z=null,W=null,K=null,H=this._targetRay,Y=this._grip,X=this._hand;if(J&&Q.session.visibilityState!=="visible-blurred"){if(X&&J.hand){K=!0;for(let k of J.hand.values()){let B=Q.getJointPose(k,$),F=this._getHandJoint(X,k);if(B!==null)F.matrix.fromArray(B.transform.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale),F.matrixWorldNeedsUpdate=!0,F.jointRadius=B.radius;F.visible=B!==null}let U=X.joints["index-finger-tip"],E=X.joints["thumb-tip"],q=U.position.distanceTo(E.position),N=0.02,M=0.005;if(X.inputState.pinching&&q>N+M)X.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:J.handedness,target:this});else if(!X.inputState.pinching&&q<=N-M)X.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:J.handedness,target:this})}else if(Y!==null&&J.gripSpace){if(W=Q.getPose(J.gripSpace,$),W!==null){if(Y.matrix.fromArray(W.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldNeedsUpdate=!0,W.linearVelocity)Y.hasLinearVelocity=!0,Y.linearVelocity.copy(W.linearVelocity);else Y.hasLinearVelocity=!1;if(W.angularVelocity)Y.hasAngularVelocity=!0,Y.angularVelocity.copy(W.angularVelocity);else Y.hasAngularVelocity=!1;if(Y.eventsEnabled)Y.dispatchEvent({type:"gripUpdated",data:J,target:this})}}if(H!==null){if(Z=Q.getPose(J.targetRaySpace,$),Z===null&&W!==null)Z=W;if(Z!==null){if(H.matrix.fromArray(Z.transform.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale),H.matrixWorldNeedsUpdate=!0,Z.linearVelocity)H.hasLinearVelocity=!0,H.linearVelocity.copy(Z.linearVelocity);else H.hasLinearVelocity=!1;if(Z.angularVelocity)H.hasAngularVelocity=!0,H.angularVelocity.copy(Z.angularVelocity);else H.hasAngularVelocity=!1;this.dispatchEvent(pW)}}}if(H!==null)H.visible=Z!==null;if(Y!==null)Y.visible=W!==null;if(X!==null)X.visible=K!==null;return this}_getHandJoint(J,Q){if(J.joints[Q.jointName]===void 0){let $=new X8;$.matrixAutoUpdate=!1,$.visible=!1,J.joints[Q.jointName]=$,J.add($)}return J.joints[Q.jointName]}}var PZ={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},dJ={h:0,s:0,l:0},y9={h:0,s:0,l:0};function t7(J,Q,$){if($<0)$+=1;if($>1)$-=1;if($<0.16666666666666666)return J+(Q-J)*6*$;if($<0.5)return Q;if($<0.6666666666666666)return J+(Q-J)*6*(0.6666666666666666-$);return J}class c0{constructor(J,Q,$){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(J,Q,$)}set(J,Q,$){if(Q===void 0&&$===void 0){let Z=J;if(Z&&Z.isColor)this.copy(Z);else if(typeof Z==="number")this.setHex(Z);else if(typeof Z==="string")this.setStyle(Z)}else this.setRGB(J,Q,$);return this}setScalar(J){return this.r=J,this.g=J,this.b=J,this}setHex(J,Q="srgb"){return J=Math.floor(J),this.r=(J>>16&255)/255,this.g=(J>>8&255)/255,this.b=(J&255)/255,m0.colorSpaceToWorking(this,Q),this}setRGB(J,Q,$,Z=m0.workingColorSpace){return this.r=J,this.g=Q,this.b=$,m0.colorSpaceToWorking(this,Z),this}setHSL(J,Q,$,Z=m0.workingColorSpace){if(J=wW(J,1),Q=l0(Q,0,1),$=l0($,0,1),Q===0)this.r=this.g=this.b=$;else{let W=$<=0.5?$*(1+Q):$+Q-$*Q,K=2*$-W;this.r=t7(K,W,J+0.3333333333333333),this.g=t7(K,W,J),this.b=t7(K,W,J-0.3333333333333333)}return m0.colorSpaceToWorking(this,Z),this}setStyle(J,Q="srgb"){function $(W){if(W===void 0)return;if(parseFloat(W)<1)S0("Color: Alpha component of "+J+" will be ignored.")}let Z;if(Z=/^(\w+)\(([^\)]*)\)/.exec(J)){let W,K=Z[1],H=Z[2];switch(K){case"rgb":case"rgba":if(W=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(W[4]),this.setRGB(Math.min(255,parseInt(W[1],10))/255,Math.min(255,parseInt(W[2],10))/255,Math.min(255,parseInt(W[3],10))/255,Q);if(W=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(W[4]),this.setRGB(Math.min(100,parseFloat(W[1]))/100,Math.min(100,parseFloat(W[2]))/100,Math.min(100,parseFloat(W[3]))/100,Q);break;case"hsl":case"hsla":if(W=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(W[4]),this.setHSL(parseFloat(W[1])/360,parseFloat(W[2])/100,parseFloat(W[3])/100,Q);break;default:S0("Color: Unknown color model "+J)}}else if(Z=/^\#([A-Fa-f\d]+)$/.exec(J)){let W=Z[1],K=W.length;if(K===3)return this.setRGB(parseInt(W.charAt(0),16)/15,parseInt(W.charAt(1),16)/15,parseInt(W.charAt(2),16)/15,Q);else if(K===6)return this.setHex(parseInt(W,16),Q);else S0("Color: Invalid hex color "+J)}else if(J&&J.length>0)return this.setColorName(J,Q);return this}setColorName(J,Q="srgb"){let $=PZ[J.toLowerCase()];if($!==void 0)this.setHex($,Q);else S0("Color: Unknown color "+J);return this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(J){return this.r=J.r,this.g=J.g,this.b=J.b,this}copySRGBToLinear(J){return this.r=F9(J.r),this.g=F9(J.g),this.b=F9(J.b),this}copyLinearToSRGB(J){return this.r=U8(J.r),this.g=U8(J.g),this.b=U8(J.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(J="srgb"){return m0.workingToColorSpace(BJ.copy(this),J),Math.round(l0(BJ.r*255,0,255))*65536+Math.round(l0(BJ.g*255,0,255))*256+Math.round(l0(BJ.b*255,0,255))}getHexString(J="srgb"){return("000000"+this.getHex(J).toString(16)).slice(-6)}getHSL(J,Q=m0.workingColorSpace){m0.workingToColorSpace(BJ.copy(this),Q);let{r:$,g:Z,b:W}=BJ,K=Math.max($,Z,W),H=Math.min($,Z,W),Y,X,U=(H+K)/2;if(H===K)Y=0,X=0;else{let E=K-H;switch(X=U<=0.5?E/(K+H):E/(2-K-H),K){case $:Y=(Z-W)/E+(Z<W?6:0);break;case Z:Y=(W-$)/E+2;break;case W:Y=($-Z)/E+4;break}Y/=6}return J.h=Y,J.s=X,J.l=U,J}getRGB(J,Q=m0.workingColorSpace){return m0.workingToColorSpace(BJ.copy(this),Q),J.r=BJ.r,J.g=BJ.g,J.b=BJ.b,J}getStyle(J="srgb"){m0.workingToColorSpace(BJ.copy(this),J);let{r:Q,g:$,b:Z}=BJ;if(J!=="srgb")return`color(${J} ${Q.toFixed(3)} ${$.toFixed(3)} ${Z.toFixed(3)})`;return`rgb(${Math.round(Q*255)},${Math.round($*255)},${Math.round(Z*255)})`}offsetHSL(J,Q,$){return this.getHSL(dJ),this.setHSL(dJ.h+J,dJ.s+Q,dJ.l+$)}add(J){return this.r+=J.r,this.g+=J.g,this.b+=J.b,this}addColors(J,Q){return this.r=J.r+Q.r,this.g=J.g+Q.g,this.b=J.b+Q.b,this}addScalar(J){return this.r+=J,this.g+=J,this.b+=J,this}sub(J){return this.r=Math.max(0,this.r-J.r),this.g=Math.max(0,this.g-J.g),this.b=Math.max(0,this.b-J.b),this}multiply(J){return this.r*=J.r,this.g*=J.g,this.b*=J.b,this}multiplyScalar(J){return this.r*=J,this.g*=J,this.b*=J,this}lerp(J,Q){return this.r+=(J.r-this.r)*Q,this.g+=(J.g-this.g)*Q,this.b+=(J.b-this.b)*Q,this}lerpColors(J,Q,$){return this.r=J.r+(Q.r-J.r)*$,this.g=J.g+(Q.g-J.g)*$,this.b=J.b+(Q.b-J.b)*$,this}lerpHSL(J,Q){if(this.getHSL(dJ),J.getHSL(y9),dJ.s===0)dJ.h=y9.h;if(y9.s===0)y9.h=dJ.h;let $=u7(dJ.h,y9.h,Q),Z=u7(dJ.s,y9.s,Q),W=u7(dJ.l,y9.l,Q);return this.setHSL($,Z,W),this}setFromVector3(J){return this.r=J.x,this.g=J.y,this.b=J.z,this}applyMatrix3(J){let Q=this.r,$=this.g,Z=this.b,W=J.elements;return this.r=W[0]*Q+W[3]*$+W[6]*Z,this.g=W[1]*Q+W[4]*$+W[7]*Z,this.b=W[2]*Q+W[5]*$+W[8]*Z,this}equals(J){return J.r===this.r&&J.g===this.g&&J.b===this.b}fromArray(J,Q=0){return this.r=J[Q],this.g=J[Q+1],this.b=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.r,J[Q+1]=this.g,J[Q+2]=this.b,J}fromBufferAttribute(J,Q){return this.r=J.getX(Q),this.g=J.getY(Q),this.b=J.getZ(Q),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}var BJ=new c0;c0.NAMES=PZ;class LQ extends Z9{constructor(){super();if(this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new A9,this.environmentIntensity=1,this.environmentRotation=new A9,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(J,Q){return super.copy(J,Q),this.background=J.background!==null?J.background.clone():null,this.environment=J.environment!==null?J.environment.clone():null,this.fog=J.fog!==null?J.fog.clone():null,this.backgroundBlurriness=J.backgroundBlurriness,this.backgroundIntensity=J.backgroundIntensity,this.backgroundRotation.copy(J.backgroundRotation),this.environmentIntensity=J.environmentIntensity,this.environmentRotation.copy(J.environmentRotation),this.overrideMaterial=J.overrideMaterial!==null?J.overrideMaterial.clone():null,this.matrixAutoUpdate=J.matrixAutoUpdate,this}toJSON(J){let Q=super.toJSON(J);if(this.fog!==null)Q.object.fog=this.fog.toJSON();return Q.object.backgroundBlurriness=this.backgroundBlurriness,Q.object.backgroundIntensity=this.backgroundIntensity,Q.object.backgroundRotation=this.backgroundRotation.toArray(),Q.object.environmentIntensity=this.environmentIntensity,Q.object.environmentRotation=this.environmentRotation.toArray(),Q}}var uJ=new m,U9=new m,e7=new m,G9=new m,e9=new m,J8=new m,q$=new m,J6=new m,Q6=new m,$6=new m,Z6=new ZJ,W6=new ZJ,K6=new ZJ;class q9{constructor(J=new m,Q=new m,$=new m){this.a=J,this.b=Q,this.c=$}static getNormal(J,Q,$,Z){Z.subVectors($,Q),uJ.subVectors(J,Q),Z.cross(uJ);let W=Z.lengthSq();if(W>0)return Z.multiplyScalar(1/Math.sqrt(W));return Z.set(0,0,0)}static getBarycoord(J,Q,$,Z,W){uJ.subVectors(Z,Q),U9.subVectors($,Q),e7.subVectors(J,Q);let K=uJ.dot(uJ),H=uJ.dot(U9),Y=uJ.dot(e7),X=U9.dot(U9),U=U9.dot(e7),E=K*X-H*H;if(E===0)return W.set(0,0,0),null;let q=1/E,N=(X*Y-H*U)*q,M=(K*U-H*Y)*q;return W.set(1-N-M,M,N)}static containsPoint(J,Q,$,Z){if(this.getBarycoord(J,Q,$,Z,G9)===null)return!1;return G9.x>=0&&G9.y>=0&&G9.x+G9.y<=1}static getInterpolation(J,Q,$,Z,W,K,H,Y){if(this.getBarycoord(J,Q,$,Z,G9)===null){if(Y.x=0,Y.y=0,"z"in Y)Y.z=0;if("w"in Y)Y.w=0;return null}return Y.setScalar(0),Y.addScaledVector(W,G9.x),Y.addScaledVector(K,G9.y),Y.addScaledVector(H,G9.z),Y}static getInterpolatedAttribute(J,Q,$,Z,W,K){return Z6.setScalar(0),W6.setScalar(0),K6.setScalar(0),Z6.fromBufferAttribute(J,Q),W6.fromBufferAttribute(J,$),K6.fromBufferAttribute(J,Z),K.setScalar(0),K.addScaledVector(Z6,W.x),K.addScaledVector(W6,W.y),K.addScaledVector(K6,W.z),K}static isFrontFacing(J,Q,$,Z){return uJ.subVectors($,Q),U9.subVectors(J,Q),uJ.cross(U9).dot(Z)<0}set(J,Q,$){return this.a.copy(J),this.b.copy(Q),this.c.copy($),this}setFromPointsAndIndices(J,Q,$,Z){return this.a.copy(J[Q]),this.b.copy(J[$]),this.c.copy(J[Z]),this}setFromAttributeAndIndices(J,Q,$,Z){return this.a.fromBufferAttribute(J,Q),this.b.fromBufferAttribute(J,$),this.c.fromBufferAttribute(J,Z),this}clone(){return new this.constructor().copy(this)}copy(J){return this.a.copy(J.a),this.b.copy(J.b),this.c.copy(J.c),this}getArea(){return uJ.subVectors(this.c,this.b),U9.subVectors(this.a,this.b),uJ.cross(U9).length()*0.5}getMidpoint(J){return J.addVectors(this.a,this.b).add(this.c).multiplyScalar(0.3333333333333333)}getNormal(J){return q9.getNormal(this.a,this.b,this.c,J)}getPlane(J){return J.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(J,Q){return q9.getBarycoord(J,this.a,this.b,this.c,Q)}getInterpolation(J,Q,$,Z,W){return q9.getInterpolation(J,this.a,this.b,this.c,Q,$,Z,W)}containsPoint(J){return q9.containsPoint(J,this.a,this.b,this.c)}isFrontFacing(J){return q9.isFrontFacing(this.a,this.b,this.c,J)}intersectsBox(J){return J.intersectsTriangle(this)}closestPointToPoint(J,Q){let $=this.a,Z=this.b,W=this.c,K,H;e9.subVectors(Z,$),J8.subVectors(W,$),J6.subVectors(J,$);let Y=e9.dot(J6),X=J8.dot(J6);if(Y<=0&&X<=0)return Q.copy($);Q6.subVectors(J,Z);let U=e9.dot(Q6),E=J8.dot(Q6);if(U>=0&&E<=U)return Q.copy(Z);let q=Y*E-U*X;if(q<=0&&Y>=0&&U<=0&&Y-U>0)return K=Y/(Y-U),Q.copy($).addScaledVector(e9,K);$6.subVectors(J,W);let N=e9.dot($6),M=J8.dot($6);if(M>=0&&N<=M)return Q.copy(W);let k=N*X-Y*M;if(k<=0&&X>=0&&M<=0)return H=X/(X-M),Q.copy($).addScaledVector(J8,H);let B=U*M-N*E;if(B<=0&&E-U>=0&&N-M>=0)return q$.subVectors(W,Z),H=(E-U)/(E-U+(N-M)),Q.copy(Z).addScaledVector(q$,H);let F=1/(B+k+q);return K=k*F,H=q*F,Q.copy($).addScaledVector(e9,K).addScaledVector(J8,H)}equals(J){return J.a.equals(this.a)&&J.b.equals(this.b)&&J.c.equals(this.c)}}class u9{constructor(J=new m(1/0,1/0,1/0),Q=new m(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=J,this.max=Q}set(J,Q){return this.min.copy(J),this.max.copy(Q),this}setFromArray(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q+=3)this.expandByPoint(cJ.fromArray(J,Q));return this}setFromBufferAttribute(J){this.makeEmpty();for(let Q=0,$=J.count;Q<$;Q++)this.expandByPoint(cJ.fromBufferAttribute(J,Q));return this}setFromPoints(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q++)this.expandByPoint(J[Q]);return this}setFromCenterAndSize(J,Q){let $=cJ.copy(Q).multiplyScalar(0.5);return this.min.copy(J).sub($),this.max.copy(J).add($),this}setFromObject(J,Q=!1){return this.makeEmpty(),this.expandByObject(J,Q)}clone(){return new this.constructor().copy(this)}copy(J){return this.min.copy(J.min),this.max.copy(J.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(J){return this.isEmpty()?J.set(0,0,0):J.addVectors(this.min,this.max).multiplyScalar(0.5)}getSize(J){return this.isEmpty()?J.set(0,0,0):J.subVectors(this.max,this.min)}expandByPoint(J){return this.min.min(J),this.max.max(J),this}expandByVector(J){return this.min.sub(J),this.max.add(J),this}expandByScalar(J){return this.min.addScalar(-J),this.max.addScalar(J),this}expandByObject(J,Q=!1){J.updateWorldMatrix(!1,!1);let $=J.geometry;if($!==void 0){let W=$.getAttribute("position");if(Q===!0&&W!==void 0&&J.isInstancedMesh!==!0&&J.isBatchedMesh!==!0)for(let K=0,H=W.count;K<H;K++){if(J.isMesh===!0)J.getVertexPosition(K,cJ);else cJ.fromBufferAttribute(W,K);cJ.applyMatrix4(J.matrixWorld),this.expandByPoint(cJ)}else{if(J.boundingBox!==void 0){if(J.boundingBox===null)J.computeBoundingBox();u8.copy(J.boundingBox)}else{if($.boundingBox===null)$.computeBoundingBox();u8.copy($.boundingBox)}u8.applyMatrix4(J.matrixWorld),this.union(u8)}}let Z=J.children;for(let W=0,K=Z.length;W<K;W++)this.expandByObject(Z[W],Q);return this}containsPoint(J){return J.x>=this.min.x&&J.x<=this.max.x&&J.y>=this.min.y&&J.y<=this.max.y&&J.z>=this.min.z&&J.z<=this.max.z}containsBox(J){return this.min.x<=J.min.x&&J.max.x<=this.max.x&&this.min.y<=J.min.y&&J.max.y<=this.max.y&&this.min.z<=J.min.z&&J.max.z<=this.max.z}getParameter(J,Q){return Q.set((J.x-this.min.x)/(this.max.x-this.min.x),(J.y-this.min.y)/(this.max.y-this.min.y),(J.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(J){return J.max.x>=this.min.x&&J.min.x<=this.max.x&&J.max.y>=this.min.y&&J.min.y<=this.max.y&&J.max.z>=this.min.z&&J.min.z<=this.max.z}intersectsSphere(J){if(J.isEmpty())return!1;return this.clampPoint(J.center,cJ),cJ.distanceToSquared(J.center)<=J.radius*J.radius}intersectsPlane(J){let Q,$;if(J.normal.x>0)Q=J.normal.x*this.min.x,$=J.normal.x*this.max.x;else Q=J.normal.x*this.max.x,$=J.normal.x*this.min.x;if(J.normal.y>0)Q+=J.normal.y*this.min.y,$+=J.normal.y*this.max.y;else Q+=J.normal.y*this.max.y,$+=J.normal.y*this.min.y;if(J.normal.z>0)Q+=J.normal.z*this.min.z,$+=J.normal.z*this.max.z;else Q+=J.normal.z*this.max.z,$+=J.normal.z*this.min.z;return Q<=-J.constant&&$>=-J.constant}intersectsTriangle(J){if(this.isEmpty())return!1;if(this.getCenter(z8),c8.subVectors(this.max,z8),Q8.subVectors(J.a,z8),$8.subVectors(J.b,z8),Z8.subVectors(J.c,z8),!H6(mW,Q8,$8,Z8,c8))return!1;B9.subVectors($8,Q8),z9.subVectors(Z8,$8),v9.subVectors(Q8,Z8);let Q=[0,-B9.z,B9.y,0,-z9.z,z9.y,0,-v9.z,v9.y,B9.z,0,-B9.x,z9.z,0,-z9.x,v9.z,0,-v9.x,-B9.y,B9.x,0,-z9.y,z9.x,0,-v9.y,v9.x,0];if(!H6(Q,Q8,$8,Z8,c8))return!1;return n8.crossVectors(B9,z9),Q=[n8.x,n8.y,n8.z],H6(Q,Q8,$8,Z8,c8)}clampPoint(J,Q){return Q.copy(J).clamp(this.min,this.max)}distanceToPoint(J){return this.clampPoint(J,cJ).distanceTo(J)}getBoundingSphere(J){if(this.isEmpty())J.makeEmpty();else this.getCenter(J.center),J.radius=this.getSize(cJ).length()*0.5;return J}intersect(J){if(this.min.max(J.min),this.max.min(J.max),this.isEmpty())this.makeEmpty();return this}union(J){return this.min.min(J.min),this.max.max(J.max),this}applyMatrix4(J){if(this.isEmpty())return this;return N9[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(J),N9[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(J),N9[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(J),N9[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(J),N9[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(J),N9[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(J),N9[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(J),N9[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(J),this.setFromPoints(N9),this}translate(J){return this.min.add(J),this.max.add(J),this}equals(J){return J.min.equals(this.min)&&J.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(J){return this.min.fromArray(J.min),this.max.fromArray(J.max),this}}var N9=[new m,new m,new m,new m,new m,new m,new m,new m],cJ=new m,u8=new u9,Q8=new m,$8=new m,Z8=new m,B9=new m,z9=new m,v9=new m,z8=new m,c8=new m,n8=new m,f9=new m,mW=[1,0,0,0,1,0,0,0,1];function H6(J,Q,$,Z,W){for(let K=0,H=J.length-3;K<=H;K+=3){f9.fromArray(J,K);let Y=W.x*Math.abs(f9.x)+W.y*Math.abs(f9.y)+W.z*Math.abs(f9.z),X=Q.dot(f9),U=$.dot(f9),E=Z.dot(f9);if(Math.max(-Math.max(X,U,E),Math.min(X,U,E))>Y)return!1}return!0}var GJ=new m,s8=new d0,lW=0;class D9 extends M9{constructor(J,Q,$=!1){super();if(Array.isArray(J))throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:lW++}),this.name="",this.array=J,this.itemSize=Q,this.count=J!==void 0?J.length/Q:0,this.normalized=$,this.usage=35044,this.updateRanges=[],this.gpuType=1015,this.version=0,this._normalizationScale=J!==void 0?OQ(J):void 0}onUploadCallback(){}set needsUpdate(J){if(J===!0)this.version++}setUsage(J){return this.usage=J,this}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}copy(J){return this.name=J.name,this.array=new J.array.constructor(J.array),this.itemSize=J.itemSize,this.count=J.count,this.normalized=J.normalized,this.usage=J.usage,this.gpuType=J.gpuType,this._normalizationScale=J._normalizationScale,this}copyAt(J,Q,$){J*=this.itemSize,$*=Q.itemSize;for(let Z=0,W=this.itemSize;Z<W;Z++)this.array[J+Z]=Q.array[$+Z];return this}copyArray(J){return this.array.set(J),this}applyMatrix3(J){if(this.itemSize===2)for(let Q=0,$=this.count;Q<$;Q++)s8.fromBufferAttribute(this,Q),s8.applyMatrix3(J),this.setXY(Q,s8.x,s8.y);else if(this.itemSize===3)for(let Q=0,$=this.count;Q<$;Q++)GJ.fromBufferAttribute(this,Q),GJ.applyMatrix3(J),this.setXYZ(Q,GJ.x,GJ.y,GJ.z);return this}applyMatrix4(J){for(let Q=0,$=this.count;Q<$;Q++)GJ.fromBufferAttribute(this,Q),GJ.applyMatrix4(J),this.setXYZ(Q,GJ.x,GJ.y,GJ.z);return this}applyNormalMatrix(J){for(let Q=0,$=this.count;Q<$;Q++)GJ.fromBufferAttribute(this,Q),GJ.applyNormalMatrix(J),this.setXYZ(Q,GJ.x,GJ.y,GJ.z);return this}transformDirection(J){for(let Q=0,$=this.count;Q<$;Q++)GJ.fromBufferAttribute(this,Q),GJ.transformDirection(J),this.setXYZ(Q,GJ.x,GJ.y,GJ.z);return this}set(J,Q=0){return this.array.set(J,Q),this}getComponent(J,Q){let $=this.array[J*this.itemSize+Q];if(this.normalized)$=this._denormalize($);return $}setComponent(J,Q,$){if(this.normalized)$=this._normalize($);return this.array[J*this.itemSize+Q]=$,this}getX(J){let Q=this.array[J*this.itemSize];if(this.normalized)Q=this._denormalize(Q);return Q}setX(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize]=Q,this}getY(J){let Q=this.array[J*this.itemSize+1];if(this.normalized)Q=this._denormalize(Q);return Q}setY(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+1]=Q,this}getZ(J){let Q=this.array[J*this.itemSize+2];if(this.normalized)Q=this._denormalize(Q);return Q}setZ(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+2]=Q,this}getW(J){let Q=this.array[J*this.itemSize+3];if(this.normalized)Q=this._denormalize(Q);return Q}setW(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+3]=Q,this}setXY(J,Q,$){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($);return this.array[J+0]=Q,this.array[J+1]=$,this}setXYZ(J,Q,$,Z){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),Z=this._normalize(Z);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=Z,this}setXYZW(J,Q,$,Z,W){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),Z=this._normalize(Z),W=this._normalize(W);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=Z,this.array[J+3]=W,this}onUpload(J){return this.onUploadCallback=J,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let J={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return J.name=this.name,J.usage=this.usage,J.gpuType=this.gpuType,J}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.max(J/Q,-1):CW(J,this.array)}_normalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.round(J*Q):TW(J,this.array)}}class A7 extends D9{constructor(J,Q,$){super(new Uint16Array(J),Q,$)}}class _7 extends D9{constructor(J,Q,$){super(new Uint32Array(J),Q,$)}}class nJ extends D9{constructor(J,Q,$){super(new Float32Array(J),Q,$)}}var dW=new u9,I8=new m,Y6=new m;class f8{constructor(J=new m,Q=-1){this.isSphere=!0,this.center=J,this.radius=Q}set(J,Q){return this.center.copy(J),this.radius=Q,this}setFromPoints(J,Q){let $=this.center;if(Q!==void 0)$.copy(Q);else dW.setFromPoints(J).getCenter($);let Z=0;for(let W=0,K=J.length;W<K;W++)Z=Math.max(Z,$.distanceToSquared(J[W]));return this.radius=Math.sqrt(Z),this}copy(J){return this.center.copy(J.center),this.radius=J.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(J){return this.radius>=0&&J.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(J){return J.distanceTo(this.center)-this.radius}intersectsSphere(J){if(this.isEmpty()||J.isEmpty())return!1;let Q=this.radius+J.radius;return J.center.distanceToSquared(this.center)<=Q*Q}intersectsBox(J){return J.intersectsSphere(this)}intersectsPlane(J){return Math.abs(J.distanceToPoint(this.center))<=this.radius}clampPoint(J,Q){let $=this.center.distanceToSquared(J);if(Q.copy(J),$>this.radius*this.radius)Q.sub(this.center).normalize(),Q.multiplyScalar(this.radius).add(this.center);return Q}getBoundingBox(J){if(this.isEmpty())return J.makeEmpty(),J;return J.set(this.center,this.center),J.expandByScalar(this.radius),J}applyMatrix4(J){return this.center.applyMatrix4(J),this.radius=this.radius*J.getMaxScaleOnAxis(),this}translate(J){return this.center.add(J),this}expandByPoint(J){if(this.isEmpty())return this.center.copy(J),this.radius=0,this;I8.subVectors(J,this.center);let Q=I8.lengthSq();if(Q>this.radius*this.radius){let $=Math.sqrt(Q),Z=($-this.radius)*0.5;this.center.addScaledVector(I8,Z/$),this.radius+=Z}return this}union(J){if(J.isEmpty())return this;if(this.isEmpty())return this.copy(J),this;if(this.center.equals(J.center)===!0)this.radius=Math.max(this.radius,J.radius);else Y6.subVectors(J.center,this.center).setLength(J.radius),this.expandByPoint(I8.copy(J.center).add(Y6)),this.expandByPoint(I8.copy(J.center).sub(Y6));return this}equals(J){return J.center.equals(this.center)&&J.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(J){return this.radius=J.radius,this.center.fromArray(J.center),this}}var uW=0,yJ=new KJ,X6=new Z9,W8=new m,TJ=new u9,A8=new u9,oJ=new m,i8=new m,o8=new m;class w9 extends M9{constructor(){super();this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:uW++}),this.uuid=j8(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(J){if(Array.isArray(J))this.index=new((AW(J))?_7:A7)(J,1);else this.index=J;return this}setIndirect(J,Q=0){return this.indirect=J,this.indirectOffset=Q,this}getIndirect(){return this.indirect}getAttribute(J){return this.attributes[J]}setAttribute(J,Q){return this.attributes[J]=Q,this}deleteAttribute(J){return delete this.attributes[J],this}hasAttribute(J){return this.attributes[J]!==void 0}addGroup(J,Q,$=0){this.groups.push({start:J,count:Q,materialIndex:$})}clearGroups(){this.groups=[]}setDrawRange(J,Q){this.drawRange.start=J,this.drawRange.count=Q}applyMatrix4(J){let Q=this.attributes.position;if(Q!==void 0)Q.applyMatrix4(J),Q.needsUpdate=!0;let $=this.attributes.normal;if($!==void 0){let W=new j0().getNormalMatrix(J);$.applyNormalMatrix(W),$.needsUpdate=!0}let Z=this.attributes.tangent;if(Z!==void 0)Z.transformDirection(J),Z.needsUpdate=!0;if(this.boundingBox!==null)this.computeBoundingBox();if(this.boundingSphere!==null)this.computeBoundingSphere();return this._transformed=!0,this}applyQuaternion(J){return yJ.makeRotationFromQuaternion(J),this.applyMatrix4(yJ),this}rotateX(J){return yJ.makeRotationX(J),this.applyMatrix4(yJ),this}rotateY(J){return yJ.makeRotationY(J),this.applyMatrix4(yJ),this}rotateZ(J){return yJ.makeRotationZ(J),this.applyMatrix4(yJ),this}translate(J,Q,$){return yJ.makeTranslation(J,Q,$),this.applyMatrix4(yJ),this}scale(J,Q,$){return yJ.makeScale(J,Q,$),this.applyMatrix4(yJ),this}lookAt(J){return X6.lookAt(J),X6.updateMatrix(),this.applyMatrix4(X6.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(W8).negate(),this.translate(W8.x,W8.y,W8.z),this}setFromPoints(J){let Q=this.getAttribute("position");if(Q===void 0){let $=[];for(let Z=0,W=J.length;Z<W;Z++){let K=J[Z];$.push(K.x,K.y,K.z||0)}this.setAttribute("position",new nJ($,3))}else{let $=Math.min(J.length,Q.count);for(let Z=0;Z<$;Z++){let W=J[Z];Q.setXYZ(Z,W.x,W.y,W.z||0)}if(J.length>Q.count)S0("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");Q.needsUpdate=!0}return this}computeBoundingBox(){if(this.boundingBox===null)this.boundingBox=new u9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){w0("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new m(-1/0,-1/0,-1/0),new m(1/0,1/0,1/0));return}if(J!==void 0){if(this.boundingBox.setFromBufferAttribute(J),Q)for(let $=0,Z=Q.length;$<Z;$++){let W=Q[$];if(TJ.setFromBufferAttribute(W),this.morphTargetsRelative)i8.addVectors(this.boundingBox.min,TJ.min),o8.addVectors(this.boundingBox.max,TJ.max),this.boundingBox.expandByPoint(i8),this.boundingBox.expandByPoint(o8);else this.boundingBox.expandByPoint(TJ.min),this.boundingBox.expandByPoint(TJ.max)}}else this.boundingBox.makeEmpty();if(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))w0('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){if(this.boundingSphere===null)this.boundingSphere=new f8;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){w0("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new m,1/0);return}if(J){let $=this.boundingSphere.center;if(TJ.setFromBufferAttribute(J),Q)for(let W=0,K=Q.length;W<K;W++){let H=Q[W];if(A8.setFromBufferAttribute(H),this.morphTargetsRelative)i8.addVectors(TJ.min,A8.min),o8.addVectors(TJ.max,A8.max),TJ.expandByPoint(i8),TJ.expandByPoint(o8);else TJ.expandByPoint(A8.min),TJ.expandByPoint(A8.max)}TJ.getCenter($);let Z=0;for(let W=0,K=J.count;W<K;W++)oJ.fromBufferAttribute(J,W),Z=Math.max(Z,$.distanceToSquared(oJ));if(Q)for(let W=0,K=Q.length;W<K;W++){let H=Q[W],Y=this.morphTargetsRelative;for(let X=0,U=H.count;X<U;X++){if(oJ.fromBufferAttribute(H,X),Y)W8.fromBufferAttribute(J,X),oJ.add(W8);Z=Math.max(Z,$.distanceToSquared(oJ))}}if(this.boundingSphere.radius=Math.sqrt(Z),isNaN(this.boundingSphere.radius))w0('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let J=this.index,Q=this.attributes;if(J===null||Q.position===void 0||Q.normal===void 0||Q.uv===void 0){w0("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let{position:$,normal:Z,uv:W}=Q,K=this.getAttribute("tangent");if(K===void 0||K.count!==$.count)K=new D9(new Float32Array(4*$.count),4),this.setAttribute("tangent",K);let H=[],Y=[],X=new Uint8Array($.count);for(let L=0;L<$.count;L++)H[L]=new m,Y[L]=new m;let U=new m,E=new m,q=new m,N=new d0,M=new d0,k=new d0,B=new m,F=new m;function D(L,T,g){X[L]=X[T]=X[g]=1,U.fromBufferAttribute($,L),E.fromBufferAttribute($,T),q.fromBufferAttribute($,g),N.fromBufferAttribute(W,L),M.fromBufferAttribute(W,T),k.fromBufferAttribute(W,g),E.sub(U),q.sub(U),M.sub(N),k.sub(N);let j=1/(M.x*k.y-k.x*M.y);if(!isFinite(j))return;B.copy(E).multiplyScalar(k.y).addScaledVector(q,-M.y).multiplyScalar(j),F.copy(q).multiplyScalar(M.x).addScaledVector(E,-k.x).multiplyScalar(j),H[L].add(B),H[T].add(B),H[g].add(B),Y[L].add(F),Y[T].add(F),Y[g].add(F)}let z=this.groups;if(z.length===0)z=[{start:0,count:J.count}];for(let L=0,T=z.length;L<T;++L){let g=z[L],j=g.start,l=g.count;for(let h=j,f=Math.min(J.count,j+l);h<f;h+=3)D(J.getX(h+0),J.getX(h+1),J.getX(h+2))}let w=new m,I=new m,P=new m,A=new m;function G(L){P.fromBufferAttribute(Z,L),A.copy(P);let T=H[L];if(w.copy(T),w.sub(P.multiplyScalar(P.dot(T))).normalize(),w.lengthSq()===0){if(Math.abs(A.x)<0.9)w.set(1,0,0);else w.set(0,1,0);w.crossVectors(A,w).normalize()}I.crossVectors(A,T);let j=I.dot(Y[L])<0?-1:1;K.setXYZW(L,w.x,w.y,w.z,j)}for(let L=0,T=$.count;L<T;++L)if(X[L])G(L);this._transformed=!0}computeVertexNormals(){let J=this.index,Q=this.getAttribute("position");if(Q!==void 0){let $=this.getAttribute("normal");if($===void 0||$.count!==Q.count)$=new D9(new Float32Array(Q.count*3),3),this.setAttribute("normal",$);else for(let q=0,N=$.count;q<N;q++)$.setXYZ(q,0,0,0);let Z=new m,W=new m,K=new m,H=new m,Y=new m,X=new m,U=new m,E=new m;if(J)for(let q=0,N=J.count;q<N;q+=3){let M=J.getX(q+0),k=J.getX(q+1),B=J.getX(q+2);Z.fromBufferAttribute(Q,M),W.fromBufferAttribute(Q,k),K.fromBufferAttribute(Q,B),U.subVectors(K,W),E.subVectors(Z,W),U.cross(E),H.fromBufferAttribute($,M),Y.fromBufferAttribute($,k),X.fromBufferAttribute($,B),H.add(U),Y.add(U),X.add(U),$.setXYZ(M,H.x,H.y,H.z),$.setXYZ(k,Y.x,Y.y,Y.z),$.setXYZ(B,X.x,X.y,X.z)}else for(let q=0,N=Q.count;q<N;q+=3)Z.fromBufferAttribute(Q,q+0),W.fromBufferAttribute(Q,q+1),K.fromBufferAttribute(Q,q+2),U.subVectors(K,W),E.subVectors(Z,W),U.cross(E),$.setXYZ(q+0,U.x,U.y,U.z),$.setXYZ(q+1,U.x,U.y,U.z),$.setXYZ(q+2,U.x,U.y,U.z);this.normalizeNormals(),$.needsUpdate=!0}}normalizeNormals(){let J=this.attributes.normal;for(let Q=0,$=J.count;Q<$;Q++)oJ.fromBufferAttribute(J,Q),oJ.normalize(),J.setXYZ(Q,oJ.x,oJ.y,oJ.z)}toNonIndexed(){function J(H,Y){let{array:X,itemSize:U,normalized:E}=H,q=new X.constructor(Y.length*U),N=0,M=0;for(let k=0,B=Y.length;k<B;k++){if(H.isInterleavedBufferAttribute)N=Y[k]*H.data.stride+H.offset;else N=Y[k]*U;for(let F=0;F<U;F++)q[M++]=X[N++]}return new D9(q,U,E)}if(this.index===null)return S0("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let Q=new w9,$=this.index.array,Z=this.attributes;for(let H in Z){let Y=Z[H],X=J(Y,$);Q.setAttribute(H,X)}let W=this.morphAttributes;for(let H in W){let Y=[],X=W[H];for(let U=0,E=X.length;U<E;U++){let q=X[U],N=J(q,$);Y.push(N)}Q.morphAttributes[H]=Y}Q.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;for(let H=0,Y=K.length;H<Y;H++){let X=K[H];Q.addGroup(X.start,X.count,X.materialIndex)}return Q}toJSON(){let J={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(J.uuid=this.uuid,J.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,J.name=this.name,Object.keys(this.userData).length>0)J.userData=this.userData;if(this.parameters!==void 0&&this._transformed!==!0){let Y=this.parameters;for(let X in Y)if(Y[X]!==void 0)J[X]=Y[X];return J}J.data={attributes:{}};let Q=this.index;if(Q!==null)J.data.index={type:Q.array.constructor.name,array:Array.prototype.slice.call(Q.array)};let $=this.attributes;for(let Y in $){let X=$[Y];J.data.attributes[Y]=X.toJSON(J.data)}let Z={},W=!1;for(let Y in this.morphAttributes){let X=this.morphAttributes[Y],U=[];for(let E=0,q=X.length;E<q;E++){let N=X[E];U.push(N.toJSON(J.data))}if(U.length>0)Z[Y]=U,W=!0}if(W)J.data.morphAttributes=Z,J.data.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;if(K.length>0)J.data.groups=JSON.parse(JSON.stringify(K));let H=this.boundingSphere;if(H!==null)J.data.boundingSphere=H.toJSON();return J}clone(){return new this.constructor().copy(this)}copy(J){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let Q={};this.name=J.name;let $=J.index;if($!==null)this.setIndex($.clone());let Z=J.attributes;for(let X in Z){let U=Z[X];this.setAttribute(X,U.clone(Q))}let W=J.morphAttributes;for(let X in W){let U=[],E=W[X];for(let q=0,N=E.length;q<N;q++)U.push(E[q].clone(Q));this.morphAttributes[X]=U}this.morphTargetsRelative=J.morphTargetsRelative;let K=J.groups;for(let X=0,U=K.length;X<U;X++){let E=K[X];this.addGroup(E.start,E.count,E.materialIndex)}let H=J.boundingBox;if(H!==null)this.boundingBox=H.clone();let Y=J.boundingSphere;if(Y!==null)this.boundingSphere=Y.clone();return this.drawRange.start=J.drawRange.start,this.drawRange.count=J.drawRange.count,this.userData=J.userData,this._transformed=J._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}var U6=new m,cW=new m,nW=new j0;class rJ{constructor(J=new m(1,0,0),Q=0){this.isPlane=!0,this.normal=J,this.constant=Q}set(J,Q){return this.normal.copy(J),this.constant=Q,this}setComponents(J,Q,$,Z){return this.normal.set(J,Q,$),this.constant=Z,this}setFromNormalAndCoplanarPoint(J,Q){return this.normal.copy(J),this.constant=-Q.dot(this.normal),this}setFromCoplanarPoints(J,Q,$){let Z=U6.subVectors($,Q).cross(cW.subVectors(J,Q)).normalize();return this.setFromNormalAndCoplanarPoint(Z,J),this}copy(J){return this.normal.copy(J.normal),this.constant=J.constant,this}normalize(){let J=1/this.normal.length();return this.normal.multiplyScalar(J),this.constant*=J,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(J){return this.normal.dot(J)+this.constant}distanceToSphere(J){return this.distanceToPoint(J.center)-J.radius}projectPoint(J,Q){return Q.copy(J).addScaledVector(this.normal,-this.distanceToPoint(J))}intersectLine(J,Q,$=!0){let Z=J.delta(U6),W=this.normal.dot(Z);if(W===0){if(this.distanceToPoint(J.start)===0)return Q.copy(J.start);return null}let K=-(J.start.dot(this.normal)+this.constant)/W;if($===!0&&(K<0||K>1))return null;return Q.copy(J.start).addScaledVector(Z,K)}intersectsLine(J){let Q=this.distanceToPoint(J.start),$=this.distanceToPoint(J.end);return Q<0&&$>0||$<0&&Q>0}intersectsBox(J){return J.intersectsPlane(this)}intersectsSphere(J){return J.intersectsPlane(this)}coplanarPoint(J){return J.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(J,Q){let $=Q||nW.getNormalMatrix(J),Z=this.coplanarPoint(U6).applyMatrix4(J),W=this.normal.applyMatrix3($).normalize();return this.constant=-Z.dot(W),this}translate(J){return this.constant-=J.dot(this.normal),this}equals(J){return J.normal.equals(this.normal)&&J.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(J){return this.normal.fromArray(J.normal),this.constant=J.constant,this}}var sW=0;class O8 extends M9{constructor(){super();this.isMaterial=!0,Object.defineProperty(this,"id",{value:sW++}),this.uuid=j8(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new c0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=7680,this.stencilZFail=7680,this.stencilZPass=7680,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(J){if(this._alphaTest>0!==J>0)this.version++;this._alphaTest=J}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(J){if(J===void 0)return;for(let Q in J){let $=J[Q];if($===void 0){S0(`Material: parameter '${Q}' has value of undefined.`);continue}let Z=this[Q];if(Z===void 0){S0(`Material: '${Q}' is not a property of THREE.${this.type}.`);continue}if(Z&&Z.isColor)Z.set($);else if(Z&&Z.isVector2&&($&&$.isVector2)||Z&&Z.isEuler&&($&&$.isEuler)||Z&&Z.isVector3&&($&&$.isVector3))Z.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(Q)J={textures:{},images:{}};let $={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};if($.uuid=this.uuid,$.type=this.type,$.blending=this.blending,$.side=this.side,$.shadowSide=this.shadowSide,$.vertexColors=this.vertexColors,$.opacity=this.opacity,$.transparent=this.transparent,$.blendSrc=this.blendSrc,$.blendDst=this.blendDst,$.blendEquation=this.blendEquation,$.blendSrcAlpha=this.blendSrcAlpha,$.blendDstAlpha=this.blendDstAlpha,$.blendEquationAlpha=this.blendEquationAlpha,$.blendColor=this.blendColor.getHex(),$.blendAlpha=this.blendAlpha,$.depthFunc=this.depthFunc,$.depthTest=this.depthTest,$.depthWrite=this.depthWrite,$.colorWrite=this.colorWrite,$.clipIntersection=this.clipIntersection,$.clipShadows=this.clipShadows,$.stencilWriteMask=this.stencilWriteMask,$.stencilFunc=this.stencilFunc,$.stencilRef=this.stencilRef,$.stencilFuncMask=this.stencilFuncMask,$.stencilFail=this.stencilFail,$.stencilZFail=this.stencilZFail,$.stencilZPass=this.stencilZPass,$.stencilWrite=this.stencilWrite,$.polygonOffset=this.polygonOffset,$.polygonOffsetFactor=this.polygonOffsetFactor,$.polygonOffsetUnits=this.polygonOffsetUnits,$.dithering=this.dithering,$.alphaTest=this.alphaTest,$.alphaHash=this.alphaHash,$.alphaToCoverage=this.alphaToCoverage,$.premultipliedAlpha=this.premultipliedAlpha,$.forceSinglePass=this.forceSinglePass,$.allowOverride=this.allowOverride,$.visible=this.visible,$.toneMapped=this.toneMapped,$.name=this.name,this.color&&this.color.isColor)$.color=this.color.getHex();if(this.roughness!==void 0)$.roughness=this.roughness;if(this.metalness!==void 0)$.metalness=this.metalness;if(this.sheen!==void 0)$.sheen=this.sheen;if(this.sheenColor&&this.sheenColor.isColor)$.sheenColor=this.sheenColor.getHex();if(this.sheenRoughness!==void 0)$.sheenRoughness=this.sheenRoughness;if(this.emissive&&this.emissive.isColor)$.emissive=this.emissive.getHex();if(this.emissiveIntensity!==void 0)$.emissiveIntensity=this.emissiveIntensity;if(this.specular&&this.specular.isColor)$.specular=this.specular.getHex();if(this.specularIntensity!==void 0)$.specularIntensity=this.specularIntensity;if(this.specularColor&&this.specularColor.isColor)$.specularColor=this.specularColor.getHex();if(this.shininess!==void 0)$.shininess=this.shininess;if(this.clearcoat!==void 0)$.clearcoat=this.clearcoat;if(this.clearcoatRoughness!==void 0)$.clearcoatRoughness=this.clearcoatRoughness;if(this.diffuseRoughness!==void 0)$.diffuseRoughness=this.diffuseRoughness;if(this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture)$.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(J).uuid;if(this.clearcoatMap&&this.clearcoatMap.isTexture)$.clearcoatMap=this.clearcoatMap.toJSON(J).uuid;if(this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture)$.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(J).uuid;if(this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture)$.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(J).uuid,$.clearcoatNormalScale=this.clearcoatNormalScale.toArray();if(this.sheenColorMap&&this.sheenColorMap.isTexture)$.sheenColorMap=this.sheenColorMap.toJSON(J).uuid;if(this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture)$.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(J).uuid;if(this.dispersion!==void 0)$.dispersion=this.dispersion;if(this.retroreflectivity!==void 0)$.retroreflectivity=this.retroreflectivity;if(this.iridescence!==void 0)$.iridescence=this.iridescence;if(this.iridescenceIOR!==void 0)$.iridescenceIOR=this.iridescenceIOR;if(this.iridescenceThicknessMinimum!==void 0)$.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum;if(this.iridescenceThicknessMaximum!==void 0)$.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum;if(this.iridescenceMap&&this.iridescenceMap.isTexture)$.iridescenceMap=this.iridescenceMap.toJSON(J).uuid;if(this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture)$.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(J).uuid;if(this.anisotropy!==void 0)$.anisotropy=this.anisotropy;if(this.anisotropyRotation!==void 0)$.anisotropyRotation=this.anisotropyRotation;if(this.anisotropyMap&&this.anisotropyMap.isTexture)$.anisotropyMap=this.anisotropyMap.toJSON(J).uuid;if(this.map&&this.map.isTexture)$.map=this.map.toJSON(J).uuid;if(this.matcap&&this.matcap.isTexture)$.matcap=this.matcap.toJSON(J).uuid;if(this.alphaMap&&this.alphaMap.isTexture)$.alphaMap=this.alphaMap.toJSON(J).uuid;if(this.lightMap&&this.lightMap.isTexture)$.lightMap=this.lightMap.toJSON(J).uuid,$.lightMapIntensity=this.lightMapIntensity;if(this.aoMap&&this.aoMap.isTexture)$.aoMap=this.aoMap.toJSON(J).uuid,$.aoMapIntensity=this.aoMapIntensity;if(this.bumpMap&&this.bumpMap.isTexture)$.bumpMap=this.bumpMap.toJSON(J).uuid,$.bumpScale=this.bumpScale;if(this.normalMap&&this.normalMap.isTexture)$.normalMap=this.normalMap.toJSON(J).uuid,$.normalMapType=this.normalMapType,$.normalScale=this.normalScale.toArray();if(this.displacementMap&&this.displacementMap.isTexture)$.displacementMap=this.displacementMap.toJSON(J).uuid,$.displacementScale=this.displacementScale,$.displacementBias=this.displacementBias;if(this.roughnessMap&&this.roughnessMap.isTexture)$.roughnessMap=this.roughnessMap.toJSON(J).uuid;if(this.metalnessMap&&this.metalnessMap.isTexture)$.metalnessMap=this.metalnessMap.toJSON(J).uuid;if(this.emissiveMap&&this.emissiveMap.isTexture)$.emissiveMap=this.emissiveMap.toJSON(J).uuid;if(this.specularMap&&this.specularMap.isTexture)$.specularMap=this.specularMap.toJSON(J).uuid;if(this.specularIntensityMap&&this.specularIntensityMap.isTexture)$.specularIntensityMap=this.specularIntensityMap.toJSON(J).uuid;if(this.specularColorMap&&this.specularColorMap.isTexture)$.specularColorMap=this.specularColorMap.toJSON(J).uuid;if(this.envMap&&this.envMap.isTexture){if($.envMap=this.envMap.toJSON(J).uuid,this.combine!==void 0)$.combine=this.combine}if(this.envMapRotation!==void 0)$.envMapRotation=this.envMapRotation.toArray();if(this.envMapIntensity!==void 0)$.envMapIntensity=this.envMapIntensity;if(this.reflectivity!==void 0)$.reflectivity=this.reflectivity;if(this.refractionRatio!==void 0)$.refractionRatio=this.refractionRatio;if(this.gradientMap&&this.gradientMap.isTexture)$.gradientMap=this.gradientMap.toJSON(J).uuid;if(this.transmission!==void 0)$.transmission=this.transmission;if(this.transmissionMap&&this.transmissionMap.isTexture)$.transmissionMap=this.transmissionMap.toJSON(J).uuid;if(this.thickness!==void 0)$.thickness=this.thickness;if(this.thicknessMap&&this.thicknessMap.isTexture)$.thicknessMap=this.thicknessMap.toJSON(J).uuid;if(this.attenuationDistance!==void 0)$.attenuationDistance=this.attenuationDistance;if(this.attenuationColor!==void 0)$.attenuationColor=this.attenuationColor.getHex();if(this.size!==void 0)$.size=this.size;if(this.sizeAttenuation!==void 0)$.sizeAttenuation=this.sizeAttenuation;if(Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0)$.clippingPlanes=this.clippingPlanes.map((W)=>W.toJSON());if(this.rotation!==void 0)$.rotation=this.rotation;if(this.depthPacking!==void 0)$.depthPacking=this.depthPacking;if(this.linewidth!==void 0)$.linewidth=this.linewidth;if(this.linecap!==void 0)$.linecap=this.linecap;if(this.linejoin!==void 0)$.linejoin=this.linejoin;if(this.dashSize!==void 0)$.dashSize=this.dashSize;if(this.gapSize!==void 0)$.gapSize=this.gapSize;if(this.scale!==void 0)$.scale=this.scale;if(this.wireframe!==void 0)$.wireframe=this.wireframe;if(this.wireframeLinewidth!==void 0)$.wireframeLinewidth=this.wireframeLinewidth;if(this.wireframeLinecap!==void 0)$.wireframeLinecap=this.wireframeLinecap;if(this.wireframeLinejoin!==void 0)$.wireframeLinejoin=this.wireframeLinejoin;if(this.flatShading!==void 0)$.flatShading=this.flatShading;if(this.fog!==void 0)$.fog=this.fog;if(Object.keys(this.userData).length>0)$.userData=this.userData;function Z(W){let K=[];for(let H in W){let Y=W[H];delete Y.metadata,K.push(Y)}return K}if(Q){let W=Z(J.textures),K=Z(J.images);if(W.length>0)$.textures=W;if(K.length>0)$.images=K}return $}fromJSON(J,Q){if(J.uuid!==void 0)this.uuid=J.uuid;if(J.name!==void 0)this.name=J.name;if(J.color!==void 0&&this.color!==void 0)this.color.setHex(J.color);if(J.roughness!==void 0)this.roughness=J.roughness;if(J.metalness!==void 0)this.metalness=J.metalness;if(J.sheen!==void 0)this.sheen=J.sheen;if(J.sheenColor!==void 0)this.sheenColor=new c0().setHex(J.sheenColor);if(J.sheenRoughness!==void 0)this.sheenRoughness=J.sheenRoughness;if(J.emissive!==void 0&&this.emissive!==void 0)this.emissive.setHex(J.emissive);if(J.specular!==void 0&&this.specular!==void 0)this.specular.setHex(J.specular);if(J.specularIntensity!==void 0)this.specularIntensity=J.specularIntensity;if(J.specularColor!==void 0&&this.specularColor!==void 0)this.specularColor.setHex(J.specularColor);if(J.shininess!==void 0)this.shininess=J.shininess;if(J.clearcoat!==void 0)this.clearcoat=J.clearcoat;if(J.clearcoatRoughness!==void 0)this.clearcoatRoughness=J.clearcoatRoughness;if(J.diffuseRoughness!==void 0)this.diffuseRoughness=J.diffuseRoughness;if(J.dispersion!==void 0)this.dispersion=J.dispersion;if(J.retroreflectivity!==void 0)this.retroreflectivity=J.retroreflectivity;if(J.iridescence!==void 0)this.iridescence=J.iridescence;if(J.iridescenceIOR!==void 0)this.iridescenceIOR=J.iridescenceIOR;if(J.iridescenceThicknessMinimum!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessMinimum;if(J.iridescenceThicknessMaximum!==void 0)this.iridescenceThicknessMaximum=J.iridescenceThicknessMaximum;if(J.iridescenceThicknessRange!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=J.iridescenceThicknessRange[1];if(J.transmission!==void 0)this.transmission=J.transmission;if(J.thickness!==void 0)this.thickness=J.thickness;if(J.attenuationDistance!==void 0)this.attenuationDistance=J.attenuationDistance===null?1/0:J.attenuationDistance;if(J.attenuationColor!==void 0&&this.attenuationColor!==void 0)this.attenuationColor.setHex(J.attenuationColor);if(J.anisotropy!==void 0)this.anisotropy=J.anisotropy;if(J.anisotropyRotation!==void 0)this.anisotropyRotation=J.anisotropyRotation;if(J.fog!==void 0)this.fog=J.fog;if(J.flatShading!==void 0)this.flatShading=J.flatShading;if(J.blending!==void 0)this.blending=J.blending;if(J.combine!==void 0)this.combine=J.combine;if(J.side!==void 0)this.side=J.side;if(J.shadowSide!==void 0)this.shadowSide=J.shadowSide;if(J.opacity!==void 0)this.opacity=J.opacity;if(J.transparent!==void 0)this.transparent=J.transparent;if(J.alphaTest!==void 0)this.alphaTest=J.alphaTest;if(J.alphaHash!==void 0)this.alphaHash=J.alphaHash;if(J.depthFunc!==void 0)this.depthFunc=J.depthFunc;if(J.depthTest!==void 0)this.depthTest=J.depthTest;if(J.depthWrite!==void 0)this.depthWrite=J.depthWrite;if(J.colorWrite!==void 0)this.colorWrite=J.colorWrite;if(J.clippingPlanes!==void 0)this.clippingPlanes=J.clippingPlanes.map(($)=>new rJ().fromJSON($));if(J.clipIntersection!==void 0)this.clipIntersection=J.clipIntersection;if(J.clipShadows!==void 0)this.clipShadows=J.clipShadows;if(J.depthPacking!==void 0)this.depthPacking=J.depthPacking;if(J.blendSrc!==void 0)this.blendSrc=J.blendSrc;if(J.blendDst!==void 0)this.blendDst=J.blendDst;if(J.blendEquation!==void 0)this.blendEquation=J.blendEquation;if(J.blendSrcAlpha!==void 0)this.blendSrcAlpha=J.blendSrcAlpha;if(J.blendDstAlpha!==void 0)this.blendDstAlpha=J.blendDstAlpha;if(J.blendEquationAlpha!==void 0)this.blendEquationAlpha=J.blendEquationAlpha;if(J.blendColor!==void 0&&this.blendColor!==void 0)this.blendColor.setHex(J.blendColor);if(J.blendAlpha!==void 0)this.blendAlpha=J.blendAlpha;if(J.stencilWriteMask!==void 0)this.stencilWriteMask=J.stencilWriteMask;if(J.stencilFunc!==void 0)this.stencilFunc=J.stencilFunc;if(J.stencilRef!==void 0)this.stencilRef=J.stencilRef;if(J.stencilFuncMask!==void 0)this.stencilFuncMask=J.stencilFuncMask;if(J.stencilFail!==void 0)this.stencilFail=J.stencilFail;if(J.stencilZFail!==void 0)this.stencilZFail=J.stencilZFail;if(J.stencilZPass!==void 0)this.stencilZPass=J.stencilZPass;if(J.stencilWrite!==void 0)this.stencilWrite=J.stencilWrite;if(J.wireframe!==void 0)this.wireframe=J.wireframe;if(J.wireframeLinewidth!==void 0)this.wireframeLinewidth=J.wireframeLinewidth;if(J.wireframeLinecap!==void 0)this.wireframeLinecap=J.wireframeLinecap;if(J.wireframeLinejoin!==void 0)this.wireframeLinejoin=J.wireframeLinejoin;if(J.rotation!==void 0)this.rotation=J.rotation;if(J.linewidth!==void 0)this.linewidth=J.linewidth;if(J.linecap!==void 0)this.linecap=J.linecap;if(J.linejoin!==void 0)this.linejoin=J.linejoin;if(J.dashSize!==void 0)this.dashSize=J.dashSize;if(J.gapSize!==void 0)this.gapSize=J.gapSize;if(J.scale!==void 0)this.scale=J.scale;if(J.polygonOffset!==void 0)this.polygonOffset=J.polygonOffset;if(J.polygonOffsetFactor!==void 0)this.polygonOffsetFactor=J.polygonOffsetFactor;if(J.polygonOffsetUnits!==void 0)this.polygonOffsetUnits=J.polygonOffsetUnits;if(J.dithering!==void 0)this.dithering=J.dithering;if(J.alphaToCoverage!==void 0)this.alphaToCoverage=J.alphaToCoverage;if(J.premultipliedAlpha!==void 0)this.premultipliedAlpha=J.premultipliedAlpha;if(J.forceSinglePass!==void 0)this.forceSinglePass=J.forceSinglePass;if(J.allowOverride!==void 0)this.allowOverride=J.allowOverride;if(J.visible!==void 0)this.visible=J.visible;if(J.toneMapped!==void 0)this.toneMapped=J.toneMapped;if(J.userData!==void 0)this.userData=J.userData;if(J.vertexColors!==void 0)if(typeof J.vertexColors==="number")this.vertexColors=J.vertexColors>0;else this.vertexColors=J.vertexColors;if(J.size!==void 0)this.size=J.size;if(J.sizeAttenuation!==void 0)this.sizeAttenuation=J.sizeAttenuation;if(J.map!==void 0)this.map=Q[J.map]||null;if(J.matcap!==void 0)this.matcap=Q[J.matcap]||null;if(J.alphaMap!==void 0)this.alphaMap=Q[J.alphaMap]||null;if(J.bumpMap!==void 0)this.bumpMap=Q[J.bumpMap]||null;if(J.bumpScale!==void 0)this.bumpScale=J.bumpScale;if(J.normalMap!==void 0)this.normalMap=Q[J.normalMap]||null;if(J.normalMapType!==void 0)this.normalMapType=J.normalMapType;if(J.normalScale!==void 0){let $=J.normalScale;if(Array.isArray($)===!1)$=[$,$];this.normalScale=new d0().fromArray($)}if(J.displacementMap!==void 0)this.displacementMap=Q[J.displacementMap]||null;if(J.displacementScale!==void 0)this.displacementScale=J.displacementScale;if(J.displacementBias!==void 0)this.displacementBias=J.displacementBias;if(J.roughnessMap!==void 0)this.roughnessMap=Q[J.roughnessMap]||null;if(J.metalnessMap!==void 0)this.metalnessMap=Q[J.metalnessMap]||null;if(J.emissiveMap!==void 0)this.emissiveMap=Q[J.emissiveMap]||null;if(J.emissiveIntensity!==void 0)this.emissiveIntensity=J.emissiveIntensity;if(J.specularMap!==void 0)this.specularMap=Q[J.specularMap]||null;if(J.specularIntensityMap!==void 0)this.specularIntensityMap=Q[J.specularIntensityMap]||null;if(J.specularColorMap!==void 0)this.specularColorMap=Q[J.specularColorMap]||null;if(J.envMap!==void 0)this.envMap=Q[J.envMap]||null;if(J.envMapRotation!==void 0)this.envMapRotation.fromArray(J.envMapRotation);if(J.envMapIntensity!==void 0)this.envMapIntensity=J.envMapIntensity;if(J.reflectivity!==void 0)this.reflectivity=J.reflectivity;if(J.refractionRatio!==void 0)this.refractionRatio=J.refractionRatio;if(J.lightMap!==void 0)this.lightMap=Q[J.lightMap]||null;if(J.lightMapIntensity!==void 0)this.lightMapIntensity=J.lightMapIntensity;if(J.aoMap!==void 0)this.aoMap=Q[J.aoMap]||null;if(J.aoMapIntensity!==void 0)this.aoMapIntensity=J.aoMapIntensity;if(J.gradientMap!==void 0)this.gradientMap=Q[J.gradientMap]||null;if(J.clearcoatMap!==void 0)this.clearcoatMap=Q[J.clearcoatMap]||null;if(J.clearcoatRoughnessMap!==void 0)this.clearcoatRoughnessMap=Q[J.clearcoatRoughnessMap]||null;if(J.clearcoatNormalMap!==void 0)this.clearcoatNormalMap=Q[J.clearcoatNormalMap]||null;if(J.clearcoatNormalScale!==void 0)this.clearcoatNormalScale=new d0().fromArray(J.clearcoatNormalScale);if(J.diffuseRoughnessMap!==void 0)this.diffuseRoughnessMap=Q[J.diffuseRoughnessMap]||null;if(J.iridescenceMap!==void 0)this.iridescenceMap=Q[J.iridescenceMap]||null;if(J.iridescenceThicknessMap!==void 0)this.iridescenceThicknessMap=Q[J.iridescenceThicknessMap]||null;if(J.transmissionMap!==void 0)this.transmissionMap=Q[J.transmissionMap]||null;if(J.thicknessMap!==void 0)this.thicknessMap=Q[J.thicknessMap]||null;if(J.anisotropyMap!==void 0)this.anisotropyMap=Q[J.anisotropyMap]||null;if(J.sheenColorMap!==void 0)this.sheenColorMap=Q[J.sheenColorMap]||null;if(J.sheenRoughnessMap!==void 0)this.sheenRoughnessMap=Q[J.sheenRoughnessMap]||null;return this}clone(){return new this.constructor().copy(this)}copy(J){this.name=J.name,this.blending=J.blending,this.side=J.side,this.vertexColors=J.vertexColors,this.opacity=J.opacity,this.transparent=J.transparent,this.blendSrc=J.blendSrc,this.blendDst=J.blendDst,this.blendEquation=J.blendEquation,this.blendSrcAlpha=J.blendSrcAlpha,this.blendDstAlpha=J.blendDstAlpha,this.blendEquationAlpha=J.blendEquationAlpha,this.blendColor.copy(J.blendColor),this.blendAlpha=J.blendAlpha,this.depthFunc=J.depthFunc,this.depthTest=J.depthTest,this.depthWrite=J.depthWrite,this.stencilWriteMask=J.stencilWriteMask,this.stencilFunc=J.stencilFunc,this.stencilRef=J.stencilRef,this.stencilFuncMask=J.stencilFuncMask,this.stencilFail=J.stencilFail,this.stencilZFail=J.stencilZFail,this.stencilZPass=J.stencilZPass,this.stencilWrite=J.stencilWrite;let Q=J.clippingPlanes,$=null;if(Q!==null){let Z=Q.length;$=Array(Z);for(let W=0;W!==Z;++W)$[W]=Q[W].clone()}return this.clippingPlanes=$,this.clipIntersection=J.clipIntersection,this.clipShadows=J.clipShadows,this.shadowSide=J.shadowSide,this.colorWrite=J.colorWrite,this.precision=J.precision,this.polygonOffset=J.polygonOffset,this.polygonOffsetFactor=J.polygonOffsetFactor,this.polygonOffsetUnits=J.polygonOffsetUnits,this.dithering=J.dithering,this.alphaTest=J.alphaTest,this.alphaHash=J.alphaHash,this.alphaToCoverage=J.alphaToCoverage,this.premultipliedAlpha=J.premultipliedAlpha,this.forceSinglePass=J.forceSinglePass,this.allowOverride=J.allowOverride,this.visible=J.visible,this.toneMapped=J.toneMapped,this.userData=JSON.parse(JSON.stringify(J.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(J){if(J===!0)this.version++}}var E9=new m,G6=new m,a8=new m,r8=new m;class VQ{constructor(J=new m,Q=new m(0,0,-1)){this.origin=J,this.direction=Q}set(J,Q){return this.origin.copy(J),this.direction.copy(Q),this}copy(J){return this.origin.copy(J.origin),this.direction.copy(J.direction),this}at(J,Q){return Q.copy(this.origin).addScaledVector(this.direction,J)}lookAt(J){return this.direction.copy(J).sub(this.origin).normalize(),this}recast(J){return this.origin.copy(this.at(J,E9)),this}closestPointToPoint(J,Q){Q.subVectors(J,this.origin);let $=Q.dot(this.direction);if($<0)return Q.copy(this.origin);return Q.copy(this.origin).addScaledVector(this.direction,$)}distanceToPoint(J){return Math.sqrt(this.distanceSqToPoint(J))}distanceSqToPoint(J){let Q=E9.subVectors(J,this.origin).dot(this.direction);if(Q<0)return this.origin.distanceToSquared(J);return E9.copy(this.origin).addScaledVector(this.direction,Q),E9.distanceToSquared(J)}distanceSqToSegment(J,Q,$,Z){G6.copy(J).add(Q).multiplyScalar(0.5),a8.copy(Q).sub(J).normalize(),r8.copy(this.origin).sub(G6);let W=J.distanceTo(Q)*0.5,K=-this.direction.dot(a8),H=r8.dot(this.direction),Y=-r8.dot(a8),X=r8.lengthSq(),U=Math.abs(1-K*K),E,q,N,M;if(U>0)if(E=K*Y-H,q=K*H-Y,M=W*U,E>=0)if(q>=-M)if(q<=M){let k=1/U;E*=k,q*=k,N=E*(E+K*q+2*H)+q*(K*E+q+2*Y)+X}else q=W,E=Math.max(0,-(K*q+H)),N=-E*E+q*(q+2*Y)+X;else q=-W,E=Math.max(0,-(K*q+H)),N=-E*E+q*(q+2*Y)+X;else if(q<=-M)E=Math.max(0,-(-K*W+H)),q=E>0?-W:Math.min(Math.max(-W,-Y),W),N=-E*E+q*(q+2*Y)+X;else if(q<=M)E=0,q=Math.min(Math.max(-W,-Y),W),N=q*(q+2*Y)+X;else E=Math.max(0,-(K*W+H)),q=E>0?W:Math.min(Math.max(-W,-Y),W),N=-E*E+q*(q+2*Y)+X;else q=K>0?-W:W,E=Math.max(0,-(K*q+H)),N=-E*E+q*(q+2*Y)+X;if($)$.copy(this.origin).addScaledVector(this.direction,E);if(Z)Z.copy(G6).addScaledVector(a8,q);return N}intersectSphere(J,Q){if(J.radius<0)return null;E9.subVectors(J.center,this.origin);let $=E9.dot(this.direction),Z=E9.dot(E9)-$*$,W=J.radius*J.radius;if(Z>W)return null;let K=Math.sqrt(W-Z),H=$-K,Y=$+K;if(Y<0)return null;if(H<0)return this.at(Y,Q);return this.at(H,Q)}intersectsSphere(J){if(J.radius<0)return!1;return this.distanceSqToPoint(J.center)<=J.radius*J.radius}distanceToPlane(J){let Q=J.normal.dot(this.direction);if(Q===0){if(J.distanceToPoint(this.origin)===0)return 0;return null}let $=-(this.origin.dot(J.normal)+J.constant)/Q;return $>=0?$:null}intersectPlane(J,Q){let $=this.distanceToPlane(J);if($===null)return null;return this.at($,Q)}intersectsPlane(J){let Q=J.distanceToPoint(this.origin);if(Q===0)return!0;if(J.normal.dot(this.direction)*Q<0)return!0;return!1}intersectBox(J,Q){let $,Z,W,K,H,Y,X=1/this.direction.x,U=1/this.direction.y,E=1/this.direction.z,q=this.origin;if(X>=0)$=(J.min.x-q.x)*X,Z=(J.max.x-q.x)*X;else $=(J.max.x-q.x)*X,Z=(J.min.x-q.x)*X;if(U>=0)W=(J.min.y-q.y)*U,K=(J.max.y-q.y)*U;else W=(J.max.y-q.y)*U,K=(J.min.y-q.y)*U;if($>K||W>Z)return null;if(W>$||isNaN($))$=W;if(K<Z||isNaN(Z))Z=K;if(E>=0)H=(J.min.z-q.z)*E,Y=(J.max.z-q.z)*E;else H=(J.max.z-q.z)*E,Y=(J.min.z-q.z)*E;if($>Y||H>Z)return null;if(H>$||$!==$)$=H;if(Y<Z||Z!==Z)Z=Y;if(Z<0)return null;return this.at($>=0?$:Z,Q)}intersectsBox(J){return this.intersectBox(J,E9)!==null}intersectTriangle(J,Q,$,Z,W){let K=this.origin,H=this.direction,Y=H.x,X=H.y,U=H.z,E=J.x-K.x,q=J.y-K.y,N=J.z-K.z,M=Q.x-K.x,k=Q.y-K.y,B=Q.z-K.z,F=$.x-K.x,D=$.y-K.y,z=$.z-K.z,w=Math.abs(Y),I=Math.abs(X),P=Math.abs(U),A,G,L,T,g,j,l,h,f,s,t,b;if(w>=I&&w>=P)if(L=Y,j=E,f=M,b=F,Y>=0)A=X,G=U,T=q,g=N,l=k,h=B,s=D,t=z;else A=U,G=X,T=N,g=q,l=B,h=k,s=z,t=D;else if(I>=P)if(L=X,j=q,f=k,b=D,X>=0)A=U,G=Y,T=N,g=E,l=B,h=M,s=z,t=F;else A=Y,G=U,T=E,g=N,l=M,h=B,s=F,t=z;else if(L=U,j=N,f=B,b=z,U>=0)A=Y,G=X,T=E,g=q,l=M,h=k,s=F,t=D;else A=X,G=Y,T=q,g=E,l=k,h=M,s=D,t=F;if(L===0)return null;let J0=A/L,c=G/L,r=1/L,V0=T-J0*j,O0=g-c*j,o=l-J0*f,Q0=h-c*f,k0=s-J0*b,_0=t-c*b,P0=k0*Q0-_0*o,L0=V0*_0-O0*k0,i0=o*O0-Q0*V0;if(Z){if(P0<0||L0<0||i0<0)return null}else if((P0<0||L0<0||i0<0)&&(P0>0||L0>0||i0>0))return null;let x0=P0+L0+i0;if(x0===0)return null;let v0=r*(P0*j+L0*f+i0*b);if(x0>0?v0<0:v0>0)return null;return this.at(v0/x0,W)}applyMatrix4(J){return this.origin.applyMatrix4(J),this.direction.transformDirection(J),this}equals(J){return J.origin.equals(this.origin)&&J.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class BQ extends O8{constructor(J){super();this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new c0(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new A9,this.combine=0,this.reflectivity=1,this.refractionRatio=0.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.lightMap=J.lightMap,this.lightMapIntensity=J.lightMapIntensity,this.aoMap=J.aoMap,this.aoMapIntensity=J.aoMapIntensity,this.specularMap=J.specularMap,this.alphaMap=J.alphaMap,this.envMap=J.envMap,this.envMapRotation.copy(J.envMapRotation),this.combine=J.combine,this.reflectivity=J.reflectivity,this.refractionRatio=J.refractionRatio,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.wireframeLinecap=J.wireframeLinecap,this.wireframeLinejoin=J.wireframeLinejoin,this.fog=J.fog,this}}var F$=new KJ,h9=new VQ,t8=new f8,D$=new m,e8=new m,J7=new m,Q7=new m,O$=new m,R$=new m,M$=new m,$7=new d0,Z7=new d0,W7=new d0,N6=new ZJ,K7=new ZJ,k$=new m,H7=new m;class W9 extends Z9{constructor(J=new w9,Q=new BQ){super();this.isMesh=!0,this.type="Mesh",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this.count=J.count,this}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let Z=Q[$[0]];if(Z!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let W=0,K=Z.length;W<K;W++){let H=Z[W].name||String(W);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=W}}}}getVertexPosition(J,Q){return this.getVertexAttribute("position",J,Q)}getVertexAttribute(J,Q,$){let Z=this.geometry,W=Z.attributes[J],K=Z.morphAttributes[J],H=Z.morphTargetsRelative;$.fromBufferAttribute(W,Q);let Y=this.morphTargetInfluences;if(K&&Y){K7.setScalar(0);for(let X=0,U=K.length;X<U;X++){let E=Y[X];if(E===0)continue;if(N6.fromBufferAttribute(K[X],Q),H)K7.addScaledVector(N6,E);else K7.addScaledVector(N6.sub($),E)}$.add(K7)}return $}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,Z=this.material,W=this.matrixWorld;if(Z===void 0)return;if($.boundingSphere===null)$.computeBoundingSphere();if(t8.copy($.boundingSphere),t8.applyMatrix4(W),h9.copy(J.ray).recast(J.near),t8.containsPoint(h9.origin)===!1){if(h9.intersectSphere(t8,D$)===null)return;if(h9.origin.distanceToSquared(D$)>(J.far-J.near)**2)return}if(F$.copy(W).invert(),h9.copy(J.ray).applyMatrix4(F$),$.boundingBox!==null){if(h9.intersectsBox($.boundingBox)===!1)return}this._computeIntersections(J,Q,h9)}_computeIntersections(J,Q,$){let Z,W=this.geometry,K=this.material,H=W.index,Y=W.attributes.position,X=W.attributes.uv,U=W.attributes.uv1,E=W.attributes.normal,q=W.groups,N=W.drawRange;if(H!==null)if(Array.isArray(K))for(let M=0,k=q.length;M<k;M++){let B=q[M],F=K[B.materialIndex],D=Math.max(B.start,N.start),z=Math.min(H.count,Math.min(B.start+B.count,N.start+N.count));for(let w=D,I=z;w<I;w+=3){let P=H.getX(w),A=H.getX(w+1),G=H.getX(w+2);if(Z=Y7(this,F,J,$,X,U,E,P,A,G),Z)Z.faceIndex=Math.floor(w/3),Z.face.materialIndex=B.materialIndex,Q.push(Z)}}else{let M=Math.max(0,N.start),k=Math.min(H.count,N.start+N.count);for(let B=M,F=k;B<F;B+=3){let D=H.getX(B),z=H.getX(B+1),w=H.getX(B+2);if(Z=Y7(this,K,J,$,X,U,E,D,z,w),Z)Z.faceIndex=Math.floor(B/3),Q.push(Z)}}else if(Y!==void 0)if(Array.isArray(K))for(let M=0,k=q.length;M<k;M++){let B=q[M],F=K[B.materialIndex],D=Math.max(B.start,N.start),z=Math.min(Y.count,Math.min(B.start+B.count,N.start+N.count));for(let w=D,I=z;w<I;w+=3){let P=w,A=w+1,G=w+2;if(Z=Y7(this,F,J,$,X,U,E,P,A,G),Z)Z.faceIndex=Math.floor(w/3),Z.face.materialIndex=B.materialIndex,Q.push(Z)}}else{let M=Math.max(0,N.start),k=Math.min(Y.count,N.start+N.count);for(let B=M,F=k;B<F;B+=3){let D=B,z=B+1,w=B+2;if(Z=Y7(this,K,J,$,X,U,E,D,z,w),Z)Z.faceIndex=Math.floor(B/3),Q.push(Z)}}}}function iW(J,Q,$,Z,W,K,H,Y){let X;if(Q.side===1)X=Z.intersectTriangle(H,K,W,!0,Y);else X=Z.intersectTriangle(W,K,H,Q.side===0,Y);if(X===null)return null;H7.copy(Y),H7.applyMatrix4(J.matrixWorld);let U=$.ray.origin.distanceTo(H7);if(U<$.near||U>$.far)return null;return{distance:U,point:H7.clone(),object:J}}function Y7(J,Q,$,Z,W,K,H,Y,X,U){J.getVertexAttribute("position",Y,e8),J.getVertexAttribute("position",X,J7),J.getVertexAttribute("position",U,Q7);let E=iW(J,Q,$,Z,e8,J7,Q7,k$);if(E){let q=new m;if(q9.getBarycoord(k$,e8,J7,Q7,q),W)J.getVertexAttribute("uv",Y,$7),J.getVertexAttribute("uv",X,Z7),J.getVertexAttribute("uv",U,W7),E.uv=new d0().addScaledVector($7,q.x).addScaledVector(Z7,q.y).addScaledVector(W7,q.z);if(K)J.getVertexAttribute("uv1",Y,$7),J.getVertexAttribute("uv1",X,Z7),J.getVertexAttribute("uv1",U,W7),E.uv1=new d0().addScaledVector($7,q.x).addScaledVector(Z7,q.y).addScaledVector(W7,q.z);if(H){if(J.getVertexAttribute("normal",Y,O$),J.getVertexAttribute("normal",X,R$),J.getVertexAttribute("normal",U,M$),E.normal=new m().addScaledVector(O$,q.x).addScaledVector(R$,q.y).addScaledVector(M$,q.z),E.normal.dot(Z.direction)>0)E.normal.multiplyScalar(-1)}let N={a:Y,b:X,c:U,normal:new m,materialIndex:0};q9.getNormal(e8,J7,Q7,N.normal),E.face=N,E.barycoord=q}return E}class zQ extends zJ{constructor(J=null,Q=1,$=1,Z,W,K,H,Y,X=1003,U=1003,E,q){super(null,K,H,Y,X,U,Z,W,E,q);this.isDataTexture=!0,this.image={data:J,width:Q,height:$},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}var b9=new f8,oW=new d0(0.5,0.5),X7=new m;class N8{constructor(J=new rJ,Q=new rJ,$=new rJ,Z=new rJ,W=new rJ,K=new rJ){this.planes=[J,Q,$,Z,W,K]}set(J,Q,$,Z,W,K){let H=this.planes;return H[0].copy(J),H[1].copy(Q),H[2].copy($),H[3].copy(Z),H[4].copy(W),H[5].copy(K),this}copy(J){let Q=this.planes;for(let $=0;$<6;$++)Q[$].copy(J.planes[$]);return this}setFromProjectionMatrix(J,Q=2000,$=!1){let Z=this.planes,W=J.elements,K=W[0],H=W[1],Y=W[2],X=W[3],U=W[4],E=W[5],q=W[6],N=W[7],M=W[8],k=W[9],B=W[10],F=W[11],D=W[12],z=W[13],w=W[14],I=W[15];if(Z[0].setComponents(X-K,N-U,F-M,I-D).normalize(),Z[1].setComponents(X+K,N+U,F+M,I+D).normalize(),Z[2].setComponents(X+H,N+E,F+k,I+z).normalize(),Z[3].setComponents(X-H,N-E,F-k,I-z).normalize(),$)Z[4].setComponents(Y,q,B,w).normalize(),Z[5].setComponents(X-Y,N-q,F-B,I-w).normalize();else if(Z[4].setComponents(X-Y,N-q,F-B,I-w).normalize(),Q===2000)Z[5].setComponents(X+Y,N+q,F+B,I+w).normalize();else if(Q===2001)Z[5].setComponents(Y,q,B,w).normalize();else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+Q);return this}intersectsObject(J){if(J.boundingSphere!==void 0){if(J.boundingSphere===null)J.computeBoundingSphere();b9.copy(J.boundingSphere).applyMatrix4(J.matrixWorld)}else{let Q=J.geometry;if(Q.boundingSphere===null)Q.computeBoundingSphere();b9.copy(Q.boundingSphere).applyMatrix4(J.matrixWorld)}return this.intersectsSphere(b9)}intersectsSprite(J){b9.center.set(0,0,0);let Q=oW.distanceTo(J.center);return b9.radius=0.7071067811865476+Q,b9.applyMatrix4(J.matrixWorld),this.intersectsSphere(b9)}intersectsSphere(J){let Q=this.planes,$=J.center,Z=-J.radius;for(let W=0;W<6;W++)if(Q[W].distanceToPoint($)<Z)return!1;return!0}intersectsBox(J){let Q=this.planes;for(let $=0;$<6;$++){let Z=Q[$];if(X7.x=Z.normal.x>0?J.max.x:J.min.x,X7.y=Z.normal.y>0?J.max.y:J.min.y,X7.z=Z.normal.z>0?J.max.z:J.min.z,Z.distanceToPoint(X7)<0)return!1}return!0}containsPoint(J){let Q=this.planes;for(let $=0;$<6;$++)if(Q[$].distanceToPoint(J)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}var L$=new KJ;class P7{constructor(){this.coordinateSystem=2000,this._frustums=[],this._count=0}setFromArrayCamera(J){let Q=J.cameras,$=this._frustums;for(let Z=0;Z<Q.length;Z++){let W=Q[Z];if(L$.multiplyMatrices(W.projectionMatrix,W.matrixWorldInverse),$[Z]===void 0)$[Z]=new N8;$[Z].setFromProjectionMatrix(L$,W.coordinateSystem,W.reversedDepth)}return this._count=Q.length,this}getFrustum(J){return this._frustums[J]}intersectsObject(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsObject(J))return!0;return!1}intersectsSprite(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSprite(J))return!0;return!1}intersectsSphere(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSphere(J))return!0;return!1}intersectsBox(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsBox(J))return!0;return!1}containsPoint(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].containsPoint(J))return!0;return!1}copy(J){this.coordinateSystem=J.coordinateSystem;let Q=this._frustums,$=J._frustums;for(let Z=0;Z<J._count;Z++){if(Q[Z]===void 0)Q[Z]=new N8;Q[Z].copy($[Z])}return this._count=J._count,this}clone(){return new P7().copy(this)}}class w7 extends zJ{constructor(J=[],Q=301,$,Z,W,K,H,Y,X,U){super(J,Q,$,Z,W,K,H,Y,X,U);this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(J){this.image=J}}class C9 extends zJ{constructor(J,Q,$=1014,Z,W,K,H=1003,Y=1003,X,U=1026,E=1){if(U!==1026&&U!==1027)throw Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let q={width:J,height:Q,depth:E};super(q,Z,W,K,H,Y,U,$,X);this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(J){return super.copy(J),this.source=new y8(Object.assign({},J.image)),this.compareFunction=J.compareFunction,this}toJSON(J){let Q=super.toJSON(J);return Q.compareFunction=this.compareFunction,Q}}class C7 extends C9{constructor(J,Q=1014,$=301,Z,W,K=1003,H=1003,Y,X=1026){let U={width:J,height:J,depth:1},E=[U,U,U,U,U,U];super(J,J,Q,$,Z,W,K,H,Y,X);this.image=E,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(J){this.image=J}}class T7 extends zJ{constructor(J=null){super();this.sourceTexture=J,this.isExternalTexture=!0}copy(J){return super.copy(J),this.sourceTexture=J.sourceTexture,this}}class R8 extends w9{constructor(J=1,Q=1,$=1,Z=1,W=1,K=1){super();this.type="BoxGeometry",this.parameters={width:J,height:Q,depth:$,widthSegments:Z,heightSegments:W,depthSegments:K};let H=this;Z=Math.floor(Z),W=Math.floor(W),K=Math.floor(K);let Y=[],X=[],U=[],E=[],q=0,N=0;M("z","y","x",-1,-1,$,Q,J,K,W,0),M("z","y","x",1,-1,$,Q,-J,K,W,1),M("x","z","y",1,1,J,$,Q,Z,K,2),M("x","z","y",1,-1,J,$,-Q,Z,K,3),M("x","y","z",1,-1,J,Q,$,Z,W,4),M("x","y","z",-1,-1,J,Q,-$,Z,W,5),this.setIndex(Y),this.setAttribute("position",new nJ(X,3)),this.setAttribute("normal",new nJ(U,3)),this.setAttribute("uv",new nJ(E,2));function M(k,B,F,D,z,w,I,P,A,G,L){let T=w/A,g=I/G,j=w/2,l=I/2,h=P/2,f=A+1,s=G+1,t=0,b=0,J0=new m;for(let c=0;c<s;c++){let r=c*g-l;for(let V0=0;V0<f;V0++){let O0=V0*T-j;J0[k]=O0*D,J0[B]=r*z,J0[F]=h,X.push(J0.x,J0.y,J0.z),J0[k]=0,J0[B]=0,J0[F]=P>0?1:-1,U.push(J0.x,J0.y,J0.z),E.push(V0/A),E.push(1-c/G),t+=1}}for(let c=0;c<G;c++)for(let r=0;r<A;r++){let V0=q+r+f*c,O0=q+r+f*(c+1),o=q+(r+1)+f*(c+1),Q0=q+(r+1)+f*c;Y.push(V0,O0,Q0),Y.push(O0,o,Q0),b+=6}H.addGroup(N,b,L),N+=b,q+=t}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new R8(J.width,J.height,J.depth,J.widthSegments,J.heightSegments,J.depthSegments)}}class M8 extends w9{constructor(J=1,Q=1,$=1,Z=1){super();this.type="PlaneGeometry",this.parameters={width:J,height:Q,widthSegments:$,heightSegments:Z};let W=J/2,K=Q/2,H=Math.floor($),Y=Math.floor(Z),X=H+1,U=Y+1,E=J/H,q=Q/Y,N=[],M=[],k=[],B=[];for(let F=0;F<U;F++){let D=F*q-K;for(let z=0;z<X;z++){let w=z*E-W;M.push(w,-D,0),k.push(0,0,1),B.push(z/H),B.push(1-F/Y)}}for(let F=0;F<Y;F++)for(let D=0;D<H;D++){let z=D+X*F,w=D+X*(F+1),I=D+1+X*(F+1),P=D+1+X*F;N.push(z,w,P),N.push(w,I,P)}this.setIndex(N),this.setAttribute("position",new nJ(M,3)),this.setAttribute("normal",new nJ(k,3)),this.setAttribute("uv",new nJ(B,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new M8(J.width,J.height,J.widthSegments,J.heightSegments)}}function c9(J){let Q={};for(let $ in J){Q[$]={};for(let Z in J[$]){let W=J[$][Z];if(V$(W))if(W.isRenderTargetTexture)S0("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),Q[$][Z]=null;else Q[$][Z]=W.clone();else if(Array.isArray(W))if(V$(W[0])){let K=[];for(let H=0,Y=W.length;H<Y;H++)K[H]=W[H].clone();Q[$][Z]=K}else Q[$][Z]=W.slice();else Q[$][Z]=W}}return Q}function IJ(J){let Q={};for(let $=0;$<J.length;$++){let Z=c9(J[$]);for(let W in Z)Q[W]=Z[W]}return Q}function V$(J){return J&&(J.isColor||J.isMatrix3||J.isMatrix4||J.isVector2||J.isVector3||J.isVector4||J.isTexture||J.isQuaternion)}function aW(J){let Q=[];for(let $=0;$<J.length;$++)Q.push(J[$].clone());return Q}function IQ(J){let Q=J.getRenderTarget();if(Q===null)return J.outputColorSpace;if(Q.isXRRenderTarget===!0)return Q.texture.colorSpace;return m0.workingColorSpace}var wZ={clone:c9,merge:IJ},rW=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,tW=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class K9 extends O8{constructor(J){super();if(this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=rW,this.fragmentShader=tW,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,J!==void 0)this.setValues(J)}copy(J){return super.copy(J),this.fragmentShader=J.fragmentShader,this.vertexShader=J.vertexShader,this.uniforms=c9(J.uniforms),this.uniformsGroups=aW(J.uniformsGroups),this.defines=Object.assign({},J.defines),this.linewidth=J.linewidth,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.fog=J.fog,this.lights=J.lights,this.clipping=J.clipping,this.extensions=Object.assign({},J.extensions),this.glslVersion=J.glslVersion,this.defaultAttributeValues=Object.assign({},J.defaultAttributeValues),this.index0AttributeName=J.index0AttributeName,this.uniformsNeedUpdate=J.uniformsNeedUpdate,this}toJSON(J){let Q=super.toJSON(J);Q.glslVersion=this.glslVersion,Q.uniforms={};for(let Z in this.uniforms){let K=this.uniforms[Z].value;if(K&&K.isTexture)Q.uniforms[Z]={type:"t",value:K.toJSON(J).uuid};else if(K&&K.isColor)Q.uniforms[Z]={type:"c",value:K.getHex()};else if(K&&K.isVector2)Q.uniforms[Z]={type:"v2",value:K.toArray()};else if(K&&K.isVector3)Q.uniforms[Z]={type:"v3",value:K.toArray()};else if(K&&K.isVector4)Q.uniforms[Z]={type:"v4",value:K.toArray()};else if(K&&K.isMatrix3)Q.uniforms[Z]={type:"m3",value:K.toArray()};else if(K&&K.isMatrix4)Q.uniforms[Z]={type:"m4",value:K.toArray()};else Q.uniforms[Z]={value:K}}if(Object.keys(this.defines).length>0)Q.defines=this.defines;Q.vertexShader=this.vertexShader,Q.fragmentShader=this.fragmentShader,Q.lights=this.lights,Q.clipping=this.clipping;let $={};for(let Z in this.extensions)if(this.extensions[Z]===!0)$[Z]=!0;if(Object.keys($).length>0)Q.extensions=$;return Q}fromJSON(J,Q){if(super.fromJSON(J,Q),J.uniforms!==void 0)for(let $ in J.uniforms){let Z=J.uniforms[$];switch(this.uniforms[$]={},Z.type){case"t":this.uniforms[$].value=Q[Z.value]||null;break;case"c":this.uniforms[$].value=new c0().setHex(Z.value);break;case"v2":this.uniforms[$].value=new d0().fromArray(Z.value);break;case"v3":this.uniforms[$].value=new m().fromArray(Z.value);break;case"v4":this.uniforms[$].value=new ZJ().fromArray(Z.value);break;case"m3":this.uniforms[$].value=new j0().fromArray(Z.value);break;case"m4":this.uniforms[$].value=new KJ().fromArray(Z.value);break;default:this.uniforms[$].value=Z.value}}if(J.defines!==void 0)this.defines=J.defines;if(J.vertexShader!==void 0)this.vertexShader=J.vertexShader;if(J.fragmentShader!==void 0)this.fragmentShader=J.fragmentShader;if(J.glslVersion!==void 0)this.glslVersion=J.glslVersion;if(J.extensions!==void 0)for(let $ in J.extensions)this.extensions[$]=J.extensions[$];if(J.lights!==void 0)this.lights=J.lights;if(J.clipping!==void 0)this.clipping=J.clipping;return this}}class AQ extends K9{constructor(J){super(J);this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class _Q extends O8{constructor(J){super();this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(J)}copy(J){return super.copy(J),this.depthPacking=J.depthPacking,this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this}}class PQ extends O8{constructor(J){super();this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(J)}copy(J){return super.copy(J),this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this}}function K8(J,Q){if(!J||J.constructor===Q)return J;if(typeof Q.BYTES_PER_ELEMENT==="number")return new Q(J);return Array.prototype.slice.call(J)}function U7(J){return J!==void 0&&J.inTangents!==void 0&&J.outTangents!==void 0}class n9{constructor(J,Q,$,Z){this.parameterPositions=J,this._cachedIndex=0,this.resultBuffer=Z!==void 0?Z:new Q.constructor($),this.sampleValues=Q,this.valueSize=$,this.settings=null,this.DefaultSettings_={}}evaluate(J){let Q=this.parameterPositions,$=this._cachedIndex,Z=Q[$],W=Q[$-1];$:{J:{let K;Q:{Z:if(!(J<Z)){for(let H=$+2;;){if(Z===void 0){if(J<W)break Z;return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}if($===H)break;if(W=Z,Z=Q[++$],J<Z)break J}K=Q.length;break Q}if(!(J>=W)){let H=Q[1];if(J<H)$=2,W=H;for(let Y=$-2;;){if(W===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if($===Y)break;if(Z=W,W=Q[--$-1],J>=W)break J}K=$,$=0;break Q}break $}while($<K){let H=$+K>>>1;if(J<Q[H])K=H;else $=H+1}if(Z=Q[$],W=Q[$-1],W===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(Z===void 0)return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}this._cachedIndex=$,this.intervalChanged_($,W,Z)}return this.interpolate_($,W,J,Z)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(J){let Q=this.resultBuffer,$=this.sampleValues,Z=this.valueSize,W=J*Z;for(let K=0;K!==Z;++K)Q[K]=$[W+K];return Q}interpolate_(){throw Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}}class wQ extends n9{constructor(J,Q,$,Z){super(J,Q,$,Z);this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:2400,endingEnd:2400}}intervalChanged_(J,Q,$){let Z=this.parameterPositions,W=J-2,K=J+1,H=Z[W],Y=Z[K];if(H===void 0)switch(this.getSettings_().endingStart){case 2401:W=J,H=2*Q-$;break;case 2402:W=Z.length-2,H=Q+Z[W]-Z[W+1];break;default:W=J,H=$}if(Y===void 0)switch(this.getSettings_().endingEnd){case 2401:K=J,Y=2*$-Q;break;case 2402:K=1,Y=$+Z[1]-Z[0];break;default:K=J-1,Y=Q}let X=($-Q)*0.5,U=this.valueSize;this._weightPrev=X/(Q-H),this._weightNext=X/(Y-$),this._offsetPrev=W*U,this._offsetNext=K*U}interpolate_(J,Q,$,Z){let W=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this._offsetPrev,E=this._offsetNext,q=this._weightPrev,N=this._weightNext,M=($-Q)/(Z-Q),k=M*M,B=k*M,F=-q*B+2*q*k-q*M,D=(1+q)*B+(-1.5-2*q)*k+(-0.5+q)*M+1,z=(-1-N)*B+(1.5+N)*k+0.5*M,w=N*B-N*k;for(let I=0;I!==H;++I)W[I]=F*K[U+I]+D*K[X+I]+z*K[Y+I]+w*K[E+I];return W}}class CQ extends n9{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J,Q,$,Z){let W=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=($-Q)/(Z-Q),E=1-U;for(let q=0;q!==H;++q)W[q]=K[X+q]*E+K[Y+q]*U;return W}}class TQ extends n9{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J){return this.copySampleValue_(J-1)}}class SQ extends n9{interpolate_(J,Q,$,Z){let W=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this.inTangents,E=this.outTangents;if(!U||!E){let M=($-Q)/(Z-Q),k=1-M;for(let B=0;B!==H;++B)W[B]=K[X+B]*k+K[Y+B]*M;return W}let q=H*2,N=J-1;for(let M=0;M!==H;++M){let k=K[X+M],B=K[Y+M],F=N*q+M*2,D=E[F],z=E[F+1],w=J*q+M*2,I=U[w],P=U[w+1],A=JK($,Q,D,I,Z);W[M]=CZ(A,k,z,P,B)}return W}}function CZ(J,Q,$,Z,W){let K=1-J;return K*K*K*Q+3*K*K*J*$+3*K*J*J*Z+J*J*J*W}function eW(J,Q,$,Z,W){let K=1-J;return 3*K*K*($-Q)+6*K*J*(Z-$)+3*J*J*(W-Z)}function JK(J,Q,$,Z,W){let K=(J-Q)/(W-Q);for(let H=0;H<8;H++){let Y=CZ(K,Q,$,Z,W)-J;if(Math.abs(Y)<0.0000000001)break;let X=eW(K,Q,$,Z,W);if(Math.abs(X)<0.0000000001)break;K=Math.max(0,Math.min(1,K-Y/X))}return K}class bJ{constructor(J,Q,$,Z){if(J===void 0)throw Error("THREE.KeyframeTrack: track name is undefined");if(Q===void 0||Q.length===0)throw Error("THREE.KeyframeTrack: no keyframes in track named "+J);this.name=J,this.times=K8(Q,this.TimeBufferType),this.values=K8($,this.ValueBufferType),this.setInterpolation(Z||this.DefaultInterpolation)}static toJSON(J){let Q=J.constructor,$;if(Q.toJSON!==this.toJSON)$=Q.toJSON(J);else{$={name:J.name,times:K8(J.times,Array),values:K8(J.values,Array)};let Z=J.getInterpolation();if(Z!==J.DefaultInterpolation)$.interpolation=Z;if(U7(J.settings))$.settings={inTangents:K8(J.settings.inTangents,Array),outTangents:K8(J.settings.outTangents,Array)}}return $.type=J.ValueTypeName,$}InterpolantFactoryMethodDiscrete(J){return new TQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodLinear(J){return new CQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodSmooth(J){return new wQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodBezier(J){let Q=new SQ(this.times,this.values,this.getValueSize(),J);if(this.settings)Q.inTangents=this.settings.inTangents,Q.outTangents=this.settings.outTangents;return Q}setInterpolation(J){let Q;switch(J){case 2300:Q=this.InterpolantFactoryMethodDiscrete;break;case 2301:Q=this.InterpolantFactoryMethodLinear;break;case 2302:Q=this.InterpolantFactoryMethodSmooth;break;case 2303:Q=this.InterpolantFactoryMethodBezier;break}if(Q===void 0){let $="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(J!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error($);return S0("KeyframeTrack:",$),this}return this.createInterpolant=Q,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return 2300;case this.InterpolantFactoryMethodLinear:return 2301;case this.InterpolantFactoryMethodSmooth:return 2302;case this.InterpolantFactoryMethodBezier:return 2303}}getValueSize(){return this.values.length/this.times.length}shift(J){if(J!==0){let Q=this.times;for(let $=0,Z=Q.length;$!==Z;++$)Q[$]+=J;if(U7(this.settings))B$(this.settings.inTangents,J),B$(this.settings.outTangents,J)}return this}scale(J){if(J!==1){let Q=this.times;for(let $=0,Z=Q.length;$!==Z;++$)Q[$]*=J;if(U7(this.settings))z$(this.settings.inTangents,J),z$(this.settings.outTangents,J)}return this}trim(J,Q){let $=this.times,Z=$.length,W=0,K=Z-1;while(W!==Z&&$[W]<J)++W;while(K!==-1&&$[K]>Q)--K;if(++K,W!==0||K!==Z){if(W>=K)K=Math.max(K,1),W=K-1;let H=this.getValueSize();this.times=$.slice(W,K),this.values=this.values.slice(W*H,K*H)}return this}validate(){let J=!0,Q=this.getValueSize();if(Q-Math.floor(Q)!==0)w0("KeyframeTrack: Invalid value size in track.",this),J=!1;let $=this.times,Z=this.values,W=$.length;if(W===0)w0("KeyframeTrack: Track is empty.",this),J=!1;let K=null;for(let H=0;H!==W;H++){let Y=$[H];if(typeof Y==="number"&&isNaN(Y)){w0("KeyframeTrack: Time is not a valid number.",this,H,Y),J=!1;break}if(K!==null&&K>Y){w0("KeyframeTrack: Out of order keys.",this,H,Y,K),J=!1;break}K=Y}if(Z!==void 0){if(PW(Z))for(let H=0,Y=Z.length;H!==Y;++H){let X=Z[H];if(isNaN(X)){w0("KeyframeTrack: Value is not a valid number.",this,H,X),J=!1;break}}}return J}optimize(){let J=this.times.slice(),Q=this.values.slice(),$=this.getValueSize(),Z=this.getInterpolation()===2302,W=J.length-1,K=1;for(let H=1;H<W;++H){let Y=!1,X=J[H],U=J[H+1];if(X!==U&&(H!==1||X!==J[0]))if(!Z){let E=H*$,q=E-$,N=E+$;for(let M=0;M!==$;++M){let k=Q[E+M];if(k!==Q[q+M]||k!==Q[N+M]){Y=!0;break}}}else Y=!0;if(Y){if(H!==K){J[K]=J[H];let E=H*$,q=K*$;for(let N=0;N!==$;++N)Q[q+N]=Q[E+N]}++K}}if(W>0){J[K]=J[W];for(let H=W*$,Y=K*$,X=0;X!==$;++X)Q[Y+X]=Q[H+X];++K}if(K!==J.length)this.times=J.slice(0,K),this.values=Q.slice(0,K*$);else this.times=J,this.values=Q;return this}clone(){let J=this.times.slice(),Q=this.values.slice(),Z=new this.constructor(this.name,J,Q);if(Z.createInterpolant=this.createInterpolant,U7(this.settings))Z.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()};return Z}}function B$(J,Q){for(let $=0,Z=J.length;$!==Z;$+=2)J[$]+=Q}function z$(J,Q){for(let $=0,Z=J.length;$!==Z;$+=2)J[$]*=Q}bJ.prototype.ValueTypeName="";bJ.prototype.TimeBufferType=Float32Array;bJ.prototype.ValueBufferType=Float32Array;bJ.prototype.DefaultInterpolation=2301;class s9 extends bJ{constructor(J,Q,$){super(J,Q,$)}}s9.prototype.ValueTypeName="bool";s9.prototype.ValueBufferType=Array;s9.prototype.DefaultInterpolation=2300;s9.prototype.InterpolantFactoryMethodLinear=void 0;s9.prototype.InterpolantFactoryMethodSmooth=void 0;class jQ extends bJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}jQ.prototype.ValueTypeName="color";class yQ extends bJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}yQ.prototype.ValueTypeName="number";class vQ extends n9{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J,Q,$,Z){let W=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=($-Q)/(Z-Q),X=J*H;for(let U=X+H;X!==U;X+=4)k9.slerpFlat(W,0,K,X-H,K,X,Y);return W}}class S7 extends bJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}InterpolantFactoryMethodLinear(J){return new vQ(this.times,this.values,this.getValueSize(),J)}}S7.prototype.ValueTypeName="quaternion";S7.prototype.InterpolantFactoryMethodSmooth=void 0;class i9 extends bJ{constructor(J,Q,$){super(J,Q,$)}}i9.prototype.ValueTypeName="string";i9.prototype.ValueBufferType=Array;i9.prototype.DefaultInterpolation=2300;i9.prototype.InterpolantFactoryMethodLinear=void 0;i9.prototype.InterpolantFactoryMethodSmooth=void 0;class fQ extends bJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}fQ.prototype.ValueTypeName="vector";class hQ{constructor(J,Q,$){let Z=this,W=!1,K=0,H=0,Y=void 0,X=[];this.onStart=void 0,this.onLoad=J,this.onProgress=Q,this.onError=$,this._abortController=null,this.itemStart=function(U){if(H++,W===!1){if(Z.onStart!==void 0)Z.onStart(U,K,H)}W=!0},this.itemEnd=function(U){if(K++,Z.onProgress!==void 0)Z.onProgress(U,K,H);if(K===H){if(W=!1,Z.onLoad!==void 0)Z.onLoad()}},this.itemError=function(U){if(Z.onError!==void 0)Z.onError(U)},this.resolveURL=function(U){if(U=U.normalize("NFC"),Y)return Y(U);return U},this.setURLModifier=function(U){return Y=U,this},this.addHandler=function(U,E){return X.push(U,E),this},this.removeHandler=function(U){let E=X.indexOf(U);if(E!==-1)X.splice(E,2);return this},this.getHandler=function(U){for(let E=0,q=X.length;E<q;E+=2){let N=X[E],M=X[E+1];if(N.global)N.lastIndex=0;if(N.test(U))return M}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){if(!this._abortController)this._abortController=new AbortController;return this._abortController}}var TZ=new hQ;class bQ{constructor(J){if(this.manager=J!==void 0?J:TZ,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(J,Q){let $=this;return new Promise(function(Z,W){$.load(J,Z,Q,W)})}parse(){}setCrossOrigin(J){return this.crossOrigin=J,this}setWithCredentials(J){return this.withCredentials=J,this}setPath(J){return this.path=J,this}setResourcePath(J){return this.resourcePath=J,this}setRequestHeader(J){return this.requestHeader=J,this}setPriority(J){return this.priority=J,this}setCache(J){return this.cache=J,this}abort(){return this}}bQ.DEFAULT_MATERIAL_NAME="__DEFAULT";var G7=new m,N7=new k9,aJ=new m;class j7 extends Z9{constructor(){super();this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new KJ,this.projectionMatrix=new KJ,this.projectionMatrixInverse=new KJ,this.coordinateSystem=2000,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(J,Q){return super.copy(J,Q),this.matrixWorldInverse.copy(J.matrixWorldInverse),this.projectionMatrix.copy(J.projectionMatrix),this.projectionMatrixInverse.copy(J.projectionMatrixInverse),this.coordinateSystem=J.coordinateSystem,this}getWorldDirection(J){return super.getWorldDirection(J).negate()}updateMatrixWorld(J){if(super.updateMatrixWorld(J),this.matrixWorld.decompose(G7,N7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(G7,N7,aJ.set(1,1,1)).invert()}updateWorldMatrix(J,Q,$=!1){let Z=super.updateWorldMatrix(J,Q,$);if(this.matrixWorld.decompose(G7,N7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(G7,N7,aJ.set(1,1,1)).invert();return Z}clone(){return new this.constructor().copy(this)}}var I9=new m,I$=new d0,A$=new d0;class vJ extends j7{constructor(J=50,Q=1,$=0.1,Z=2000){super();this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=J,this.zoom=1,this.near=$,this.far=Z,this.focus=10,this.aspect=Q,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.fov=J.fov,this.zoom=J.zoom,this.near=J.near,this.far=J.far,this.focus=J.focus,this.aspect=J.aspect,this.view=J.view===null?null:Object.assign({},J.view),this.filmGauge=J.filmGauge,this.filmOffset=J.filmOffset,this}setFocalLength(J){let Q=0.5*this.getFilmHeight()/J;this.fov=q7*2*Math.atan(Q),this.updateProjectionMatrix()}getFocalLength(){let J=Math.tan(d7*0.5*this.fov);return 0.5*this.getFilmHeight()/J}getEffectiveFOV(){return q7*2*Math.atan(Math.tan(d7*0.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(J,Q,$){I9.set(-1,-1,0.5).applyMatrix4(this.projectionMatrixInverse),Q.set(I9.x,I9.y).multiplyScalar(-J/I9.z),I9.set(1,1,0.5).applyMatrix4(this.projectionMatrixInverse),$.set(I9.x,I9.y).multiplyScalar(-J/I9.z)}getViewSize(J,Q){return this.getViewBounds(J,I$,A$),Q.subVectors(A$,I$)}setViewOffset(J,Q,$,Z,W,K){if(this.aspect=J/Q,this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=Z,this.view.width=W,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=this.near,Q=J*Math.tan(d7*0.5*this.fov)/this.zoom,$=2*Q,Z=this.aspect*$,W=-0.5*Z,K=this.view;if(this.view!==null&&this.view.enabled){let{fullWidth:Y,fullHeight:X}=K;W+=K.offsetX*Z/Y,Q-=K.offsetY*$/X,Z*=K.width/Y,$*=K.height/X}let H=this.filmOffset;if(H!==0)W+=J*H/this.getFilmWidth();this.projectionMatrix.makePerspective(W,W+Z,Q,Q-$,J,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.fov=this.fov,Q.object.zoom=this.zoom,Q.object.near=this.near,Q.object.far=this.far,Q.object.focus=this.focus,Q.object.aspect=this.aspect,this.view!==null)Q.object.view=Object.assign({},this.view);return Q.object.filmGauge=this.filmGauge,Q.object.filmOffset=this.filmOffset,Q}}class y7 extends j7{constructor(J=-1,Q=1,$=1,Z=-1,W=0.1,K=2000){super();this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=J,this.right=Q,this.top=$,this.bottom=Z,this.near=W,this.far=K,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.left=J.left,this.right=J.right,this.top=J.top,this.bottom=J.bottom,this.near=J.near,this.far=J.far,this.zoom=J.zoom,this.view=J.view===null?null:Object.assign({},J.view),this}setViewOffset(J,Q,$,Z,W,K){if(this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=Z,this.view.width=W,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=(this.right-this.left)/(2*this.zoom),Q=(this.top-this.bottom)/(2*this.zoom),$=(this.right+this.left)/2,Z=(this.top+this.bottom)/2,W=$-J,K=$+J,H=Z+Q,Y=Z-Q;if(this.view!==null&&this.view.enabled){let X=(this.right-this.left)/this.view.fullWidth/this.zoom,U=(this.top-this.bottom)/this.view.fullHeight/this.zoom;W+=X*this.view.offsetX,K=W+X*this.view.width,H-=U*this.view.offsetY,Y=H-U*this.view.height}this.projectionMatrix.makeOrthographic(W,K,H,Y,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.zoom=this.zoom,Q.object.left=this.left,Q.object.right=this.right,Q.object.top=this.top,Q.object.bottom=this.bottom,Q.object.near=this.near,Q.object.far=this.far,this.view!==null)Q.object.view=Object.assign({},this.view);return Q}}var H8=-90,Y8=1;class h8 extends Z9{constructor(J,Q,$){super();this.type="CubeCamera",this.renderTarget=$,this.coordinateSystem=null,this.activeMipmapLevel=0;let Z=new vJ(H8,Y8,J,Q);Z.layers=this.layers,this.add(Z);let W=new vJ(H8,Y8,J,Q);W.layers=this.layers,this.add(W);let K=new vJ(H8,Y8,J,Q);K.layers=this.layers,this.add(K);let H=new vJ(H8,Y8,J,Q);H.layers=this.layers,this.add(H);let Y=new vJ(H8,Y8,J,Q);Y.layers=this.layers,this.add(Y);let X=new vJ(H8,Y8,J,Q);X.layers=this.layers,this.add(X)}updateCoordinateSystem(){let J=this.coordinateSystem,Q=this.children.concat(),[$,Z,W,K,H,Y]=Q;for(let X of Q)this.remove(X);if(J===2000)$.up.set(0,1,0),$.lookAt(1,0,0),Z.up.set(0,1,0),Z.lookAt(-1,0,0),W.up.set(0,0,-1),W.lookAt(0,1,0),K.up.set(0,0,1),K.lookAt(0,-1,0),H.up.set(0,1,0),H.lookAt(0,0,1),Y.up.set(0,1,0),Y.lookAt(0,0,-1);else if(J===2001)$.up.set(0,-1,0),$.lookAt(-1,0,0),Z.up.set(0,-1,0),Z.lookAt(1,0,0),W.up.set(0,0,1),W.lookAt(0,1,0),K.up.set(0,0,-1),K.lookAt(0,-1,0),H.up.set(0,-1,0),H.lookAt(0,0,1),Y.up.set(0,-1,0),Y.lookAt(0,0,-1);else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+J);for(let X of Q)this.add(X),X.updateMatrixWorld()}update(J,Q){if(this.parent===null)this.updateMatrixWorld();let{renderTarget:$,activeMipmapLevel:Z}=this;if(this.coordinateSystem!==J.coordinateSystem)this.coordinateSystem=J.coordinateSystem,this.updateCoordinateSystem();let[W,K,H,Y,X,U]=this.children,E=J.getRenderTarget(),q=J.getActiveCubeFace(),N=J.getActiveMipmapLevel(),M=J.xr.enabled;J.xr.enabled=!1;let k=$.texture.mipmapsAutoUpdate;$.texture.mipmapsAutoUpdate=!1;let B=!1;if(J.isWebGLRenderer===!0)B=J.state.buffers.depth.getReversed();else B=J.reversedDepthBuffer;if(J.setRenderTarget($,0,Z),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,W),J.setRenderTarget($,1,Z),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,K),J.setRenderTarget($,2,Z),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,H),J.setRenderTarget($,3,Z),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Y),J.setRenderTarget($,4,Z),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,X),$.texture.mipmapsAutoUpdate=k,J.setRenderTarget($,5,Z),B&&J.autoClear===!1)J.clearDepth();J.render(Q,U),J.setRenderTarget(E,q,N),J.xr.enabled=M,$.texture.needsPMREMUpdate=!0}}class xQ extends vJ{constructor(J=[]){super();this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=J,this.perCameraFrustumCulled=!1}}var gQ="\\[\\]\\.:\\/",QK=new RegExp("["+gQ+"]","g"),pQ="[^"+gQ+"]",$K="[^"+gQ.replace("\\.","")+"]",ZK=/((?:WC+[\/:])*)/.source.replace("WC",pQ),WK=/(WCOD+)?/.source.replace("WCOD",$K),KK=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",pQ),HK=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",pQ),YK=new RegExp("^"+ZK+WK+KK+HK+"$"),XK=["material","materials","bones","map"],E7=["__proto__","constructor","prototype"];class SZ{constructor(J,Q,$){let Z=$||o0.parseTrackName(Q);this._targetGroup=J,this._bindings=J.subscribe_(Q,Z)}getValue(J,Q){this.bind();let $=this._targetGroup.nCachedObjects_,Z=this._bindings[$];if(Z!==void 0)Z.getValue(J,Q)}setValue(J,Q){let $=this._bindings;for(let Z=this._targetGroup.nCachedObjects_,W=$.length;Z!==W;++Z)$[Z].setValue(J,Q)}bind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].bind()}unbind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].unbind()}}class o0{constructor(J,Q,$){this.path=Q,this.parsedPath=$||o0.parseTrackName(Q),this.node=o0.findNode(J,this.parsedPath.nodeName),this.rootNode=J,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(J,Q,$){if(!(J&&J.isAnimationObjectGroup))return new o0(J,Q,$);else return new o0.Composite(J,Q,$)}static sanitizeNodeName(J){return J.replace(/\s/g,"_").replace(QK,"")}static parseTrackName(J){let Q=YK.exec(J);if(Q===null)throw Error("THREE.PropertyBinding: Cannot parse trackName: "+J);let $={nodeName:Q[2],objectName:Q[3],objectIndex:Q[4],propertyName:Q[5],propertyIndex:Q[6]},Z=$.nodeName&&$.nodeName.lastIndexOf(".");if(Z!==void 0&&Z!==-1){let W=$.nodeName.substring(Z+1);if(XK.indexOf(W)!==-1)$.nodeName=$.nodeName.substring(0,Z),$.objectName=W}if($.propertyName===null||$.propertyName.length===0)throw Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+J);return $}static findNode(J,Q){if(Q===void 0||Q===""||Q==="."||Q===-1||Q===J.name||Q===J.uuid)return J;if(J.skeleton){let $=J.skeleton.getBoneByName(Q);if($!==void 0)return $}if(J.children){let $=function(W){for(let K=0;K<W.length;K++){let H=W[K];if(H.name===Q||H.uuid===Q)return H;let Y=$(H.children);if(Y)return Y}return null},Z=$(J.children);if(Z)return Z}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(J,Q){J[Q]=this.targetObject[this.propertyName]}_getValue_array(J,Q){let $=this.resolvedProperty;for(let Z=0,W=$.length;Z!==W;++Z)J[Q++]=$[Z]}_getValue_arrayElement(J,Q){J[Q]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(J,Q){this.resolvedProperty.toArray(J,Q)}_setValue_direct(J,Q){this.targetObject[this.propertyName]=J[Q]}_setValue_direct_setNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(J,Q){let $=this.resolvedProperty;for(let Z=0,W=$.length;Z!==W;++Z)$[Z]=J[Q++]}_setValue_array_setNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let Z=0,W=$.length;Z!==W;++Z)$[Z]=J[Q++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let Z=0,W=$.length;Z!==W;++Z)$[Z]=J[Q++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q]}_setValue_arrayElement_setNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(J,Q){this.resolvedProperty.fromArray(J,Q)}_setValue_fromArray_setNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(J,Q){this.bind(),this.getValue(J,Q)}_setValue_unbound(J,Q){this.bind(),this.setValue(J,Q)}bind(){let J=this.node,Q=this.parsedPath,$=Q.objectName,Z=Q.propertyName,W=Q.propertyIndex;if(!J)J=o0.findNode(this.rootNode,Q.nodeName),this.node=J;if(this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!J){S0("PropertyBinding: No target node found for track: "+this.path+".");return}if(E7.includes($)||E7.includes(Q.objectIndex)||E7.includes(Z)||E7.includes(W)){w0("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if($){let X=Q.objectIndex;switch($){case"materials":if(!J.material){w0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.materials){w0("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}J=J.material.materials;break;case"bones":if(!J.skeleton){w0("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}J=J.skeleton.bones;for(let U=0;U<J.length;U++)if(J[U].name===X){X=U;break}break;case"map":if("map"in J){J=J.map;break}if(!J.material){w0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.map){w0("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}J=J.material.map;break;default:if(J[$]===void 0){w0("PropertyBinding: Can not bind to objectName of node undefined.",this);return}J=J[$]}if(X!==void 0){if(J[X]===void 0){w0("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,J);return}J=J[X]}}let K=J[Z];if(K===void 0){let X=Q.nodeName;w0("PropertyBinding: Trying to update property for track: "+X+"."+Z+" but it wasn't found.",J);return}let H=this.Versioning.None;if(this.targetObject=J,J.isMaterial===!0)H=this.Versioning.NeedsUpdate;else if(J.isObject3D===!0)H=this.Versioning.MatrixWorldNeedsUpdate;let Y=this.BindingType.Direct;if(W!==void 0){if(Z==="morphTargetInfluences"){if(!J.geometry){w0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!J.geometry.morphAttributes){w0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}if(J.morphTargetDictionary[W]!==void 0)W=J.morphTargetDictionary[W]}if(K[W]===void 0){w0("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",J);return}Y=this.BindingType.ArrayElement,this.resolvedProperty=K,this.propertyIndex=W}else if(K.fromArray!==void 0&&K.toArray!==void 0)Y=this.BindingType.HasFromToArray,this.resolvedProperty=K;else if(Array.isArray(K))Y=this.BindingType.EntireArray,this.resolvedProperty=K;else this.propertyName=Z;this.getValue=this.GetterByBindingType[Y],this.setValue=this.SetterByBindingTypeAndVersioning[Y][H]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}o0.Composite=SZ;o0.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};o0.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};o0.prototype.GetterByBindingType=[o0.prototype._getValue_direct,o0.prototype._getValue_array,o0.prototype._getValue_arrayElement,o0.prototype._getValue_toArray];o0.prototype.SetterByBindingTypeAndVersioning=[[o0.prototype._setValue_direct,o0.prototype._setValue_direct_setNeedsUpdate,o0.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[o0.prototype._setValue_array,o0.prototype._setValue_array_setNeedsUpdate,o0.prototype._setValue_array_setMatrixWorldNeedsUpdate],[o0.prototype._setValue_arrayElement,o0.prototype._setValue_arrayElement_setNeedsUpdate,o0.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[o0.prototype._setValue_fromArray,o0.prototype._setValue_fromArray_setNeedsUpdate,o0.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var tU=new Float32Array(1);class jZ{static{this.prototype.isMatrix2=!0}constructor(J,Q,$,Z){if(this.elements=[1,0,0,1],J!==void 0)this.set(J,Q,$,Z)}identity(){return this.set(1,0,0,1),this}fromArray(J,Q=0){for(let $=0;$<4;$++)this.elements[$]=J[$+Q];return this}set(J,Q,$,Z){let W=this.elements;return W[0]=J,W[2]=Q,W[1]=$,W[3]=Z,this}}function mQ(J,Q,$,Z){let W=UK(Z);switch($){case 1021:return J*Q;case 1028:return J*Q/W.components*W.byteLength;case 1029:return J*Q/W.components*W.byteLength;case 1030:return J*Q*2/W.components*W.byteLength;case 1031:return J*Q*2/W.components*W.byteLength;case 1022:return J*Q*3/W.components*W.byteLength;case 1023:return J*Q*4/W.components*W.byteLength;case 1033:return J*Q*4/W.components*W.byteLength;case 33776:case 33777:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 33778:case 33779:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 35841:case 35843:return Math.max(J,16)*Math.max(Q,8)/4;case 35840:case 35842:return Math.max(J,8)*Math.max(Q,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 37496:case 37490:case 37491:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37808:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37809:return Math.floor((J+4)/5)*Math.floor((Q+3)/4)*16;case 37810:return Math.floor((J+4)/5)*Math.floor((Q+4)/5)*16;case 37811:return Math.floor((J+5)/6)*Math.floor((Q+4)/5)*16;case 37812:return Math.floor((J+5)/6)*Math.floor((Q+5)/6)*16;case 37813:return Math.floor((J+7)/8)*Math.floor((Q+4)/5)*16;case 37814:return Math.floor((J+7)/8)*Math.floor((Q+5)/6)*16;case 37815:return Math.floor((J+7)/8)*Math.floor((Q+7)/8)*16;case 37816:return Math.floor((J+9)/10)*Math.floor((Q+4)/5)*16;case 37817:return Math.floor((J+9)/10)*Math.floor((Q+5)/6)*16;case 37818:return Math.floor((J+9)/10)*Math.floor((Q+7)/8)*16;case 37819:return Math.floor((J+9)/10)*Math.floor((Q+9)/10)*16;case 37820:return Math.floor((J+11)/12)*Math.floor((Q+9)/10)*16;case 37821:return Math.floor((J+11)/12)*Math.floor((Q+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(J/4)*Math.ceil(Q/4)*16;case 36283:case 36284:return Math.ceil(J/4)*Math.ceil(Q/4)*8;case 36285:case 36286:return Math.ceil(J/4)*Math.ceil(Q/4)*16}throw Error(`Unable to determine texture byte length for ${$} format.`)}function UK(J){switch(J){case 1009:case 1010:return{byteLength:1,components:1};case 1012:case 1011:case 1016:return{byteLength:2,components:1};case 1017:case 1018:return{byteLength:2,components:4};case 1014:case 1013:case 1015:return{byteLength:4,components:1};case 35902:case 35899:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${J}.`)}if(typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));if(typeof window<"u")if(window.__THREE__)S0("WARNING: Multiple instances of Three.js being imported.");else window.__THREE__="188";function JW(){let J=null,Q=!1,$=null,Z=null;function W(K,H){Z=J.requestAnimationFrame(W),$(K,H)}return{start:function(){if(Q===!0)return;if($===null)return;if(J===null)return;Z=J.requestAnimationFrame(W),Q=!0},stop:function(){if(J!==null)J.cancelAnimationFrame(Z);Q=!1},setAnimationLoop:function(K){$=K},setContext:function(K){J=K}}}function GK(J){let Q=new WeakMap;function $(X,U){let{array:E,usage:q}=X,N=E.byteLength,M=J.createBuffer();J.bindBuffer(U,M),J.bufferData(U,E,q),X.onUploadCallback();let k;if(E instanceof Float32Array)k=J.FLOAT;else if(typeof Float16Array<"u"&&E instanceof Float16Array)k=J.HALF_FLOAT;else if(E instanceof Uint16Array)k=J.UNSIGNED_SHORT;else if(E instanceof Int16Array)k=J.SHORT;else if(E instanceof Uint32Array)k=J.UNSIGNED_INT;else if(E instanceof Int32Array)k=J.INT;else if(E instanceof Int8Array)k=J.BYTE;else if(E instanceof Uint8Array)k=J.UNSIGNED_BYTE;else if(E instanceof Uint8ClampedArray)k=J.UNSIGNED_BYTE;else throw Error("THREE.WebGLAttributes: Unsupported buffer data format: "+E);return{buffer:M,type:k,bytesPerElement:E.BYTES_PER_ELEMENT,version:X.version,size:N}}function Z(X,U,E){let{array:q,updateRanges:N}=U;if(J.bindBuffer(E,X),N.length===0)J.bufferSubData(E,0,q);else{N.sort(W);let M=0;for(let k=1;k<N.length;k++){let B=N[M],F=N[k];if(F.start<=B.start+B.count+1)B.count=Math.max(B.count,F.start+F.count-B.start);else++M,N[M]=F}N.length=M+1;for(let k=0,B=N.length;k<B;k++){let F=N[k];J.bufferSubData(E,F.start*q.BYTES_PER_ELEMENT,q,F.start,F.count)}U.clearUpdateRanges()}U.onUploadCallback()}function W(X,U){return X.start-U.start}function K(X){if(X.isInterleavedBufferAttribute)X=X.data;return Q.get(X)}function H(X){if(X.isInterleavedBufferAttribute)X=X.data;let U=Q.get(X);if(U)J.deleteBuffer(U.buffer),Q.delete(X)}function Y(X,U){if(X.isInterleavedBufferAttribute)X=X.data;if(X.isGLBufferAttribute){let q=Q.get(X);if(!q||q.version<X.version)Q.set(X,{buffer:X.buffer,type:X.type,bytesPerElement:X.elementSize,version:X.version});return}let E=Q.get(X);if(E===void 0)Q.set(X,$(X,U));else if(E.version<X.version){if(E.size!==X.array.byteLength)throw Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");Z(E.buffer,X,U),E.version=X.version}}return{get:K,remove:H,update:Y}}var NK=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,EK=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,qK=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,FK=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,DK=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,OK=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,RK=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,MK=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,kK=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,LK=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,VK=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,BK=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,zK=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,IK=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,AK=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,_K=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,PK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,wK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,CK=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,TK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,SK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,jK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,yK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,vK=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,fK=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,hK=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,bK=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,xK=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,gK=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,pK="gl_FragColor = linearToOutputTexel( gl_FragColor );",mK=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,lK=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,dK=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,uK=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,cK=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,nK=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,sK=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,iK=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,oK=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,aK=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,rK=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,tK=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,eK=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,JH=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,QH=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,$H=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,ZH=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,WH=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,KH=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,HH=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,YH=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,XH=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,UH=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,GH=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,NH=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,EH=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,qH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,FH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,DH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,OH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,RH=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,MH=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,kH=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,LH=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,VH=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,BH=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,zH=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,IH=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,AH=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,_H=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,PH=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,wH=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,CH=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,TH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,SH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,jH=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,yH=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,vH=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,fH=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,hH=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,bH=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,xH=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,gH=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,pH=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,mH=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,lH=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dH=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,uH=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,cH=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,nH=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,sH=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,iH=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,oH=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,aH=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,rH=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,tH=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,eH=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,JY=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,QY=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,$Y=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,ZY=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,WY=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,KY=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,HY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,YY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,XY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,UY=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,GY=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,NY=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,EY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,qY=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,FY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,DY=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,OY=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,RY=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,MY=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,kY=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,LY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,VY=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,BY=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,zY=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,IY=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,AY=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_Y=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,PY=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wY=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,CY=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,TY=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,SY=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,jY=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,yY=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,vY=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,fY=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hY=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,bY=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xY=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,gY=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,pY=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,mY=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,lY=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,dY=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,h0={alphahash_fragment:NK,alphahash_pars_fragment:EK,alphamap_fragment:qK,alphamap_pars_fragment:FK,alphatest_fragment:DK,alphatest_pars_fragment:OK,aomap_fragment:RK,aomap_pars_fragment:MK,batching_pars_vertex:kK,batching_vertex:LK,begin_vertex:VK,beginnormal_vertex:BK,bsdfs:zK,iridescence_fragment:IK,bumpmap_pars_fragment:AK,clipping_planes_fragment:_K,clipping_planes_pars_fragment:PK,clipping_planes_pars_vertex:wK,clipping_planes_vertex:CK,color_fragment:TK,color_pars_fragment:SK,color_pars_vertex:jK,color_vertex:yK,common:vK,defaultnormal_vertex:fK,displacementmap_pars_vertex:hK,displacementmap_vertex:bK,emissivemap_fragment:xK,emissivemap_pars_fragment:gK,colorspace_fragment:pK,colorspace_pars_fragment:mK,envmap_fragment:lK,envmap_common_pars_fragment:dK,envmap_pars_fragment:uK,envmap_pars_vertex:cK,envmap_physical_pars_fragment:$H,envmap_vertex:nK,fog_vertex:sK,fog_pars_vertex:iK,fog_fragment:oK,fog_pars_fragment:aK,gradientmap_pars_fragment:rK,lightmap_pars_fragment:tK,lights_lambert_fragment:eK,lights_lambert_pars_fragment:JH,lights_pars_begin:QH,lights_toon_fragment:ZH,lights_toon_pars_fragment:WH,lights_phong_fragment:KH,lights_phong_pars_fragment:HH,lights_physical_fragment:YH,lights_physical_pars_fragment:XH,lights_fragment_begin:UH,lights_fragment_maps:GH,lights_fragment_end:NH,lightprobes_pars_fragment:EH,logdepthbuf_fragment:qH,logdepthbuf_pars_fragment:FH,logdepthbuf_pars_vertex:DH,logdepthbuf_vertex:OH,map_fragment:RH,map_pars_fragment:MH,map_particle_fragment:kH,map_particle_pars_fragment:LH,metalnessmap_fragment:VH,metalnessmap_pars_fragment:BH,morphinstance_vertex:zH,morphcolor_vertex:IH,morphnormal_vertex:AH,morphtarget_pars_vertex:_H,morphtarget_vertex:PH,normal_fragment_begin:wH,normal_fragment_maps:CH,normal_pars_fragment:TH,normal_pars_vertex:SH,normal_vertex:jH,normalmap_pars_fragment:yH,clearcoat_normal_fragment_begin:vH,clearcoat_normal_fragment_maps:fH,clearcoat_pars_fragment:hH,iridescence_pars_fragment:bH,opaque_fragment:xH,packing:gH,premultiplied_alpha_fragment:pH,project_vertex:mH,dithering_fragment:lH,dithering_pars_fragment:dH,roughnessmap_fragment:uH,roughnessmap_pars_fragment:cH,shadowmap_pars_fragment:nH,shadowmap_pars_vertex:sH,shadowmap_vertex:iH,shadowmask_pars_fragment:oH,skinbase_vertex:aH,skinning_pars_vertex:rH,skinning_vertex:tH,skinnormal_vertex:eH,specularmap_fragment:JY,specularmap_pars_fragment:QY,tonemapping_fragment:$Y,tonemapping_pars_fragment:ZY,transmission_fragment:WY,transmission_pars_fragment:KY,uv_pars_fragment:HY,uv_pars_vertex:YY,uv_vertex:XY,worldpos_vertex:UY,background_vert:GY,background_frag:NY,backgroundCube_vert:EY,backgroundCube_frag:qY,cube_vert:FY,cube_frag:DY,depth_vert:OY,depth_frag:RY,distance_vert:MY,distance_frag:kY,equirect_vert:LY,equirect_frag:VY,linedashed_vert:BY,linedashed_frag:zY,meshbasic_vert:IY,meshbasic_frag:AY,meshlambert_vert:_Y,meshlambert_frag:PY,meshmatcap_vert:wY,meshmatcap_frag:CY,meshnormal_vert:TY,meshnormal_frag:SY,meshphong_vert:jY,meshphong_frag:yY,meshphysical_vert:vY,meshphysical_frag:fY,meshtoon_vert:hY,meshtoon_frag:bY,points_vert:xY,points_frag:gY,shadow_vert:pY,shadow_frag:mY,sprite_vert:lY,sprite_frag:dY};class x7 extends hJ{constructor(J=1,Q={}){super(J,J,Q);this.isWebGLCubeRenderTarget=!0;let $={width:J,height:J,depth:1},Z=[$,$,$,$,$,$];this.texture=new w7(Z),this._setTextureOptions(Q),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(J,Q){this.texture.type=Q.type,this.texture.colorSpace=Q.colorSpace,this.texture.generateMipmaps=Q.generateMipmaps,this.texture.minFilter=Q.minFilter,this.texture.magFilter=Q.magFilter;let $={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},Z=new R8(5,5,5),W=new K9({name:"CubemapFromEquirect",uniforms:c9($.uniforms),vertexShader:$.vertexShader,fragmentShader:$.fragmentShader,side:PJ,blending:x9});W.uniforms.tEquirect.value=Q;let K=new W9(Z,W),H=Q.minFilter;if(Q.minFilter===D8)Q.minFilter=fJ;return new h8(1,10,this).update(J,K),Q.minFilter=H,K.geometry.dispose(),K.material.dispose(),this}clear(J,Q=!0,$=!0,Z=!0){let W=J.getRenderTarget();for(let K=0;K<6;K++)J.setRenderTarget(this,K),J.clear(Q,$,Z);J.setRenderTarget(W)}}class cQ{constructor(J,Q){this._renderer=J,this._name=Q,this._cubeCamera=new h8(1,10,null),this._boxMesh=new W9(new R8(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(J,Q){let $;if(J.mapping===g9||J.mapping===_9){if(this._cubemapMaterial===null)this._cubemapMaterial=vZ(this._name);$=this._cubemapMaterial,$.uniforms.flipEnvMap.value=J.isRenderTargetTexture===!1?-1:1}else{if(this._equirectMaterial===null)this._equirectMaterial=yZ(this._name);$=this._equirectMaterial}return $.uniforms.envMap.value=J,this.render(Q,0,$),Q}render(J,Q,$){let Z=this._boxMesh,W=this._cubeCamera;Z.material=$,W.renderTarget=J,W.activeMipmapLevel=Q;let K=J.width>>Q;J.viewport.set(0,0,K,K),W.update(this._renderer,Z),J.viewport.set(0,0,J.width,J.height)}compileCubemapShader(){if(this._cubemapMaterial===null)this._cubemapMaterial=vZ(this._name),this._compileMaterial(this._cubemapMaterial)}compileEquirectangularShader(){if(this._equirectMaterial===null)this._equirectMaterial=yZ(this._name),this._compileMaterial(this._equirectMaterial)}dispose(){if(this._cubemapMaterial!==null)this._cubemapMaterial.dispose();if(this._equirectMaterial!==null)this._equirectMaterial.dispose();this._boxMesh.geometry.dispose()}_compileMaterial(J){this._boxMesh.material=J,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}}function h7(J,Q,$){return new x7(J,{minFilter:D8,generateMipmaps:Q,type:$9,colorSpace:XQ,depthBuffer:$})}function k8(J,Q,$){return new K9({name:J,uniforms:Q,vertexShader:h0.cube_vert,fragmentShader:$,side:PJ,blending:x9,depthTest:!1,depthWrite:!1})}function yZ(J){return k8(J+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function vZ(J){return k8(J+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var uY=256,fZ=256,cY=512;class QW{constructor(J){this._cubeMapGenerator=new cQ(J,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(J,Q,$=null){let Z=Q*9-1,W=(Z<0?Math.max(Z+1,0):Math.pow(2,Z))/64,K=Math.min(Math.max(B7(6/W),16),uY),H=Math.min(2*K,fZ),Y=2/H,X=2/K,U=Math.max(Math.sqrt(Math.max(W*W-X*X/3-Y*Y/6,0)),0.25*X);if($!==null&&$.width!==K)$.dispose(),$=null;if($===null)$=h7(K,!1,!1),$.texture.minFilter=fJ;let E=this._getSourceTarget(J);if(this._blurMaterial===null)this._blurMaterial=nY();let q=this._blurMaterial.uniforms;return q.envMap.value=E.texture,q.falloff.value=-0.5/(U*U),q.level.value=Math.log2(E.width/H),q.sourceSize.value=H,q.radius.value=K>16?Math.ceil(4*U/Y):0,this._cubeMapGenerator.render($,0,this._blurMaterial),$}dispose(){if(this._sourceTarget!==null)this._sourceTarget.dispose();if(this._blurMaterial!==null)this._blurMaterial.dispose();this._cubeMapGenerator.dispose()}_getSourceTarget(J){let Q=J.image,Z=J.mapping===g9||J.mapping===_9?Q[0].width||Q[0].image.width:Q.width/8,W=Math.min(Math.max(B7(Z),fZ),cY);if(this._sourceTarget!==null&&this._sourceTarget.width!==W)this._sourceTarget.dispose(),this._sourceTarget=null;if(this._sourceTarget===null)this._sourceTarget=h7(W,!0,!1);return this._cubeMapGenerator.fromTexture(J,this._sourceTarget),this._sourceTarget}}function nY(){return k8("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var E0={common:{diffuse:{value:new c0(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new j0},alphaMap:{value:null},alphaMapTransform:{value:new j0},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new j0}},envmap:{envMap:{value:null},envMapRotation:{value:new j0},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:0.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new j0}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new j0}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new j0},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new j0},normalScale:{value:new d0(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new j0},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new j0}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new j0}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new j0}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:0.00025},fogNear:{value:1},fogFar:{value:2000},fogColor:{value:new c0(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new c0(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new j0},alphaTest:{value:0},uvTransform:{value:new j0}},sprite:{diffuse:{value:new c0(16777215)},opacity:{value:1},center:{value:new d0(0.5,0.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new j0},alphaMap:{value:null},alphaMapTransform:{value:new j0},alphaTest:{value:0}}},Y9={basic:{uniforms:IJ([E0.common,E0.specularmap,E0.envmap,E0.aomap,E0.lightmap,E0.fog]),vertexShader:h0.meshbasic_vert,fragmentShader:h0.meshbasic_frag},lambert:{uniforms:IJ([E0.common,E0.specularmap,E0.envmap,E0.aomap,E0.lightmap,E0.emissivemap,E0.bumpmap,E0.normalmap,E0.displacementmap,E0.fog,E0.lights,{emissive:{value:new c0(0)},envMapIntensity:{value:1}}]),vertexShader:h0.meshlambert_vert,fragmentShader:h0.meshlambert_frag},phong:{uniforms:IJ([E0.common,E0.specularmap,E0.envmap,E0.aomap,E0.lightmap,E0.emissivemap,E0.bumpmap,E0.normalmap,E0.displacementmap,E0.fog,E0.lights,{emissive:{value:new c0(0)},specular:{value:new c0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:h0.meshphong_vert,fragmentShader:h0.meshphong_frag},standard:{uniforms:IJ([E0.common,E0.envmap,E0.aomap,E0.lightmap,E0.emissivemap,E0.bumpmap,E0.normalmap,E0.displacementmap,E0.roughnessmap,E0.metalnessmap,E0.fog,E0.lights,{emissive:{value:new c0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:h0.meshphysical_vert,fragmentShader:h0.meshphysical_frag},toon:{uniforms:IJ([E0.common,E0.aomap,E0.lightmap,E0.emissivemap,E0.bumpmap,E0.normalmap,E0.displacementmap,E0.gradientmap,E0.fog,E0.lights,{emissive:{value:new c0(0)}}]),vertexShader:h0.meshtoon_vert,fragmentShader:h0.meshtoon_frag},matcap:{uniforms:IJ([E0.common,E0.bumpmap,E0.normalmap,E0.displacementmap,E0.fog,{matcap:{value:null}}]),vertexShader:h0.meshmatcap_vert,fragmentShader:h0.meshmatcap_frag},points:{uniforms:IJ([E0.points,E0.fog]),vertexShader:h0.points_vert,fragmentShader:h0.points_frag},dashed:{uniforms:IJ([E0.common,E0.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:h0.linedashed_vert,fragmentShader:h0.linedashed_frag},depth:{uniforms:IJ([E0.common,E0.displacementmap]),vertexShader:h0.depth_vert,fragmentShader:h0.depth_frag},normal:{uniforms:IJ([E0.common,E0.bumpmap,E0.normalmap,E0.displacementmap,{opacity:{value:1}}]),vertexShader:h0.meshnormal_vert,fragmentShader:h0.meshnormal_frag},sprite:{uniforms:IJ([E0.sprite,E0.fog]),vertexShader:h0.sprite_vert,fragmentShader:h0.sprite_frag},background:{uniforms:{uvTransform:{value:new j0},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:h0.background_vert,fragmentShader:h0.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new j0}},vertexShader:h0.backgroundCube_vert,fragmentShader:h0.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:h0.cube_vert,fragmentShader:h0.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:h0.equirect_vert,fragmentShader:h0.equirect_frag},distance:{uniforms:IJ([E0.common,E0.displacementmap,{referencePosition:{value:new m},nearDistance:{value:1},farDistance:{value:1000}}]),vertexShader:h0.distance_vert,fragmentShader:h0.distance_frag},shadow:{uniforms:IJ([E0.lights,E0.fog,{color:{value:new c0(0)},opacity:{value:1}}]),vertexShader:h0.shadow_vert,fragmentShader:h0.shadow_frag}};Y9.physical={uniforms:IJ([Y9.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new j0},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new j0},clearcoatNormalScale:{value:new d0(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new j0},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new j0},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new j0},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new j0},sheen:{value:0},sheenColor:{value:new c0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new j0},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new j0},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new j0},transmissionSamplerSize:{value:new d0},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new j0},attenuationDistance:{value:0},attenuationColor:{value:new c0(0)},specularColor:{value:new c0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new j0},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new j0},anisotropyVector:{value:new d0},anisotropyMap:{value:null},anisotropyMapTransform:{value:new j0}}]),vertexShader:h0.meshphysical_vert,fragmentShader:h0.meshphysical_frag};var v7={r:0,b:0,g:0},sY=new KJ,$W=new j0;$W.set(-1,0,0,0,1,0,0,0,1);function iY(J,Q,$,Z,W,K){let H=new c0(0),Y=W===!0?0:1,X,U,E=null,q=0,N=null,M=new WeakMap,k=null;function B(P){let A=P.isScene===!0?P.background:null;if(A&&A.isTexture){let G=A.mapping;if((G===g9||G===_9||G===C8||G===T8)&&P.backgroundBlurriness>0&&A.isPMREMTexture===!1)A=F(P);else A=Q.get(A)}return A}function F(P){let A=P.background,G=M.get(P);if(G===void 0)G={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){G.texture.removeEventListener("dispose",G.onTextureDispose),G.texture=null,G.renderTarget.dispose(),G.renderTarget=null}},M.set(P,G);let L=P.backgroundBlurriness;if(G.texture!==A||G.version!==A.pmremVersion||G.blurriness!==L){let T=A.image;if(!(T&&(A.isCubeTexture===!0?T.length===6&&T.includes(void 0)===!1:T.height>0)))return null;if(k===null)k=new QW(J);if(G.renderTarget=k.fromTexture(A,L,G.renderTarget),G.texture!==A){if(G.texture!==null)G.texture.removeEventListener("dispose",G.onTextureDispose);A.addEventListener("dispose",G.onTextureDispose),G.texture=A}G.version=A.pmremVersion,G.blurriness=L}return G.renderTarget.texture}function D(P){let A=!1,G=B(P);if(G===null)w(H,Y);else if(G&&G.isColor)w(G,1),A=!0;let L=J.xr.getEnvironmentBlendMode();if(L==="additive")$.buffers.color.setClear(0,0,0,1,K);else if(L==="alpha-blend")$.buffers.color.setClear(0,0,0,0,K);if(J.autoClear||A)$.buffers.depth.setTest(!0),$.buffers.depth.setMask(!0),$.buffers.color.setMask(!0),J.clear(J.autoClearColor,J.autoClearDepth,J.autoClearStencil)}function z(P,A){let G=B(A);if(G&&G.isCubeTexture){if(U===void 0)U=new W9(new R8(1,1,1),new K9({name:"BackgroundCubeMaterial",uniforms:c9(Y9.backgroundCube.uniforms),vertexShader:Y9.backgroundCube.vertexShader,fragmentShader:Y9.backgroundCube.fragmentShader,side:PJ,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),U.geometry.deleteAttribute("normal"),U.geometry.deleteAttribute("uv"),U.onBeforeRender=function(L,T,g){this.matrixWorld.copyPosition(g.matrixWorld)},Object.defineProperty(U.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),Z.update(U);if(U.material.uniforms.envMap.value=G,U.material.uniforms.backgroundBlurriness.value=A.backgroundBlurriness,U.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,U.material.uniforms.backgroundRotation.value.setFromMatrix4(sY.makeRotationFromEuler(A.backgroundRotation)).transpose(),G.isRenderTargetTexture===!1)U.material.uniforms.backgroundRotation.value.premultiply($W);if(U.material.toneMapped=m0.getTransfer(G.colorSpace)!==t0,E!==G||q!==G.version||N!==J.toneMapping)U.material.needsUpdate=!0,E=G,q=G.version,N=J.toneMapping;U.layers.enableAll(),P.unshift(U,U.geometry,U.material,0,0,null)}else if(G&&G.isTexture){if(X===void 0)X=new W9(new M8(2,2),new K9({name:"BackgroundMaterial",uniforms:c9(Y9.background.uniforms),vertexShader:Y9.background.vertexShader,fragmentShader:Y9.background.fragmentShader,side:q8,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),X.geometry.deleteAttribute("normal"),Object.defineProperty(X.material,"map",{get:function(){return this.uniforms.t2D.value}}),Z.update(X);if(X.material.uniforms.t2D.value=G,X.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,X.material.toneMapped=m0.getTransfer(G.colorSpace)!==t0,G.matrixAutoUpdate===!0)G.updateMatrix();if(X.material.uniforms.uvTransform.value.copy(G.matrix),E!==G||q!==G.version||N!==J.toneMapping)X.material.needsUpdate=!0,E=G,q=G.version,N=J.toneMapping;X.layers.enableAll(),P.unshift(X,X.geometry,X.material,0,0,null)}}function w(P,A){P.getRGB(v7,IQ(J)),$.buffers.color.setClear(v7.r,v7.g,v7.b,A,K)}function I(){if(U!==void 0)U.geometry.dispose(),U.material.dispose(),U=void 0;if(X!==void 0)X.geometry.dispose(),X.material.dispose(),X=void 0;if(M=new WeakMap,k!==null)k.dispose(),k=null}return{getClearColor:function(){return H},setClearColor:function(P,A=1){H.set(P),Y=A,w(H,Y)},getClearAlpha:function(){return Y},setClearAlpha:function(P){Y=P,w(H,Y)},render:D,addToRenderList:z,dispose:I}}function oY(J,Q){let $=J.getParameter(J.MAX_VERTEX_ATTRIBS),Z={},W=N(null),K=W,H=!1;function Y(j,l,h,f,s){let t=!1,b=q(j,f,h,l);if(K!==b)K=b,U(K.object);if(t=M(j,f,h,s),t)k(j,f,h,s);if(s!==null)Q.update(s,J.ELEMENT_ARRAY_BUFFER);if(t||H){if(H=!1,I(j,l,h,f),s!==null)J.bindBuffer(J.ELEMENT_ARRAY_BUFFER,Q.get(s).buffer)}}function X(){return J.createVertexArray()}function U(j){return J.bindVertexArray(j)}function E(j){return J.deleteVertexArray(j)}function q(j,l,h,f){let s=f.wireframe===!0,t=Z[l.id];if(t===void 0)t={},Z[l.id]=t;let b=j.isInstancedMesh===!0?j.id:0,J0=t[b];if(J0===void 0)J0={},t[b]=J0;let c=J0[h.id];if(c===void 0)c={},J0[h.id]=c;let r=c[s];if(r===void 0)r=N(X()),c[s]=r;return r}function N(j){let l=[],h=[],f=[];for(let s=0;s<$;s++)l[s]=0,h[s]=0,f[s]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:l,enabledAttributes:h,attributeDivisors:f,object:j,attributes:{},index:null}}function M(j,l,h,f){let s=K.attributes,t=l.attributes,b=0,J0=h.getAttributes();for(let c in J0)if(J0[c].location>=0){let V0=s[c],O0=t[c];if(O0===void 0){if(c==="instanceMatrix"&&j.instanceMatrix)O0=j.instanceMatrix;if(c==="instanceColor"&&j.instanceColor)O0=j.instanceColor}if(V0===void 0)return!0;if(V0.attribute!==O0)return!0;if(O0&&V0.data!==O0.data)return!0;b++}if(K.attributesNum!==b)return!0;if(K.index!==f)return!0;return!1}function k(j,l,h,f){let s={},t=l.attributes,b=0,J0=h.getAttributes();for(let c in J0)if(J0[c].location>=0){let V0=t[c];if(V0===void 0){if(c==="instanceMatrix"&&j.instanceMatrix)V0=j.instanceMatrix;if(c==="instanceColor"&&j.instanceColor)V0=j.instanceColor}let O0={};if(O0.attribute=V0,V0&&V0.data)O0.data=V0.data;s[c]=O0,b++}K.attributes=s,K.attributesNum=b,K.index=f}function B(){let j=K.newAttributes;for(let l=0,h=j.length;l<h;l++)j[l]=0}function F(j){D(j,0)}function D(j,l){let{newAttributes:h,enabledAttributes:f,attributeDivisors:s}=K;if(h[j]=1,f[j]===0)J.enableVertexAttribArray(j),f[j]=1;if(s[j]!==l)J.vertexAttribDivisor(j,l),s[j]=l}function z(){let{newAttributes:j,enabledAttributes:l}=K;for(let h=0,f=l.length;h<f;h++)if(l[h]!==j[h])J.disableVertexAttribArray(h),l[h]=0}function w(j,l,h,f,s,t,b){if(b===!0)J.vertexAttribIPointer(j,l,h,s,t);else J.vertexAttribPointer(j,l,h,f,s,t)}function I(j,l,h,f){B();let s=f.attributes,t=h.getAttributes(),b=l.defaultAttributeValues;for(let J0 in t){let c=t[J0];if(c.location>=0){let r=s[J0];if(r===void 0){if(J0==="instanceMatrix"&&j.instanceMatrix)r=j.instanceMatrix;if(J0==="instanceColor"&&j.instanceColor)r=j.instanceColor}if(r!==void 0){let{normalized:V0,itemSize:O0}=r,o=Q.get(r);if(o===void 0)continue;let{buffer:Q0,type:k0,bytesPerElement:_0}=o,P0=k0===J.INT||k0===J.UNSIGNED_INT||r.gpuType===A6;if(r.isInterleavedBufferAttribute){let L0=r.data,i0=L0.isInterleavedBuffer===!0?L0.stride:L0.itemSize,x0=r.offset;if(L0.isInstancedInterleavedBuffer||L0.isInstancedBufferAttribute){for(let v0=0;v0<c.locationSize;v0++)D(c.location+v0,L0.meshPerAttribute);if(j.isInstancedMesh!==!0&&f._maxInstanceCount===void 0)f._maxInstanceCount=L0.meshPerAttribute*L0.count}else for(let v0=0;v0<c.locationSize;v0++)F(c.location+v0);J.bindBuffer(J.ARRAY_BUFFER,Q0);for(let v0=0;v0<c.locationSize;v0++)w(c.location+v0,O0/c.locationSize,k0,V0,i0*_0,(x0+O0/c.locationSize*v0)*_0,P0)}else{if(r.isInstancedBufferAttribute){for(let L0=0;L0<c.locationSize;L0++)D(c.location+L0,r.meshPerAttribute);if(j.isInstancedMesh!==!0&&f._maxInstanceCount===void 0)f._maxInstanceCount=r.meshPerAttribute*r.count}else for(let L0=0;L0<c.locationSize;L0++)F(c.location+L0);J.bindBuffer(J.ARRAY_BUFFER,Q0);for(let L0=0;L0<c.locationSize;L0++)w(c.location+L0,O0/c.locationSize,k0,V0,O0*_0,O0/c.locationSize*L0*_0,P0)}}else if(b!==void 0){let V0=b[J0];if(V0!==void 0)switch(V0.length){case 2:J.vertexAttrib2fv(c.location,V0);break;case 3:J.vertexAttrib3fv(c.location,V0);break;case 4:J.vertexAttrib4fv(c.location,V0);break;default:J.vertexAttrib1fv(c.location,V0)}}}}z()}function P(){T();for(let j in Z){let l=Z[j];for(let h in l){let f=l[h];for(let s in f){let t=f[s];for(let b in t)E(t[b].object),delete t[b];delete f[s]}}delete Z[j]}}function A(j){if(Z[j.id]===void 0)return;let l=Z[j.id];for(let h in l){let f=l[h];for(let s in f){let t=f[s];for(let b in t)E(t[b].object),delete t[b];delete f[s]}}delete Z[j.id]}function G(j){for(let l in Z){let h=Z[l];for(let f in h){let s=h[f];if(s[j.id]===void 0)continue;let t=s[j.id];for(let b in t)E(t[b].object),delete t[b];delete s[j.id]}}}function L(j){for(let l in Z){let h=Z[l],f=j.isInstancedMesh===!0?j.id:0,s=h[f];if(s===void 0)continue;for(let t in s){let b=s[t];for(let J0 in b)E(b[J0].object),delete b[J0];delete s[t]}if(delete h[f],Object.keys(h).length===0)delete Z[l]}}function T(){if(g(),H=!0,K===W)return;K=W,U(K.object)}function g(){W.geometry=null,W.program=null,W.wireframe=!1}return{setup:Y,reset:T,resetDefaultState:g,dispose:P,releaseStatesOfGeometry:A,releaseStatesOfObject:L,releaseStatesOfProgram:G,initAttributes:B,enableAttribute:F,disableUnusedAttributes:z}}function aY(J,Q,$){let Z;function W(X){Z=X}function K(X,U){J.drawArrays(Z,X,U),$.update(U,Z,1)}function H(X,U,E){if(E===0)return;J.drawArraysInstanced(Z,X,U,E),$.update(U,Z,E)}function Y(X,U,E){if(E===0)return;Q.get("WEBGL_multi_draw").multiDrawArraysWEBGL(Z,X,0,U,0,E);let N=0;for(let M=0;M<E;M++)N+=U[M];$.update(N,Z,1)}this.setMode=W,this.render=K,this.renderInstances=H,this.renderMultiDraw=Y}function rY(J,Q,$,Z){let W;function K(){if(W!==void 0)return W;if(Q.has("EXT_texture_filter_anisotropic")===!0){let G=Q.get("EXT_texture_filter_anisotropic");W=J.getParameter(G.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else W=0;return W}function H(G){if(G!==O9&&Z.convert(G)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_FORMAT))return!1;return!0}function Y(G){let L=G===$9&&(Q.has("EXT_color_buffer_half_float")||Q.has("EXT_color_buffer_float"));if(G!==sJ&&G!==Q9&&!L&&Z.convert(G)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_TYPE))return!1;return!0}function X(G){if(G==="highp"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.HIGH_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.HIGH_FLOAT).precision>0)return"highp";G="mediump"}if(G==="mediump"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.MEDIUM_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.MEDIUM_FLOAT).precision>0)return"mediump"}return"lowp"}let U=$.precision!==void 0?$.precision:"highp",E=X(U);if(E!==U)S0("WebGLRenderer:",U,"not supported, using",E,"instead."),U=E;let q=$.reversedDepthBuffer===!0&&Q.has("EXT_clip_control"),N=$.logarithmicDepthBuffer===!0&&q===!1;if($.reversedDepthBuffer===!0&&q===!1)S0("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.");if($.logarithmicDepthBuffer===!0&&q===!0)S0("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let M=J.getParameter(J.MAX_TEXTURE_IMAGE_UNITS),k=J.getParameter(J.MAX_VERTEX_TEXTURE_IMAGE_UNITS),B=J.getParameter(J.MAX_TEXTURE_SIZE),F=J.getParameter(J.MAX_CUBE_MAP_TEXTURE_SIZE),D=J.getParameter(J.MAX_VERTEX_ATTRIBS),z=J.getParameter(J.MAX_VERTEX_UNIFORM_VECTORS),w=J.getParameter(J.MAX_VARYING_VECTORS),I=J.getParameter(J.MAX_FRAGMENT_UNIFORM_VECTORS),P=J.getParameter(J.MAX_SAMPLES),A=J.getParameter(J.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:K,getMaxPrecision:X,textureFormatReadable:H,textureTypeReadable:Y,precision:U,logarithmicDepthBuffer:N,reversedDepthBuffer:q,maxTextures:M,maxVertexTextures:k,maxTextureSize:B,maxCubemapSize:F,maxAttributes:D,maxVertexUniforms:z,maxVaryings:w,maxFragmentUniforms:I,maxSamples:P,samples:A}}function tY(J){let Q=this,$=null,Z=0,W=!1,K=!1,H=new rJ,Y=new j0,X={value:null,needsUpdate:!1};this.uniform=X,this.numPlanes=0,this.numIntersection=0,this.init=function(q,N){let M=q.length!==0||N||Z!==0||W;return W=N,Z=q.length,M},this.beginShadows=function(){K=!0,E(null)},this.endShadows=function(){K=!1},this.setGlobalState=function(q,N){$=E(q,N,0)},this.setState=function(q,N,M){let{clippingPlanes:k,clipIntersection:B,clipShadows:F}=q,D=J.get(q);if(!W||k===null||k.length===0||K&&!F)if(K)E(null);else U();else{let z=K?0:Z,w=z*4,I=D.clippingState||null;X.value=I,I=E(k,N,w,M);for(let P=0;P!==w;++P)I[P]=$[P];D.clippingState=I,this.numIntersection=B?this.numPlanes:0,this.numPlanes+=z}};function U(){if(X.value!==$)X.value=$,X.needsUpdate=Z>0;Q.numPlanes=Z,Q.numIntersection=0}function E(q,N,M,k){let B=q!==null?q.length:0,F=null;if(B!==0){if(F=X.value,k!==!0||F===null){let D=M+B*4,z=N.matrixWorldInverse;if(Y.getNormalMatrix(z),F===null||F.length<D)F=new Float32Array(D);for(let w=0,I=M;w!==B;++w,I+=4)H.copy(q[w]).applyMatrix4(z,Y),H.normal.toArray(F,I),F[I+3]=H.constant}X.value=F,X.needsUpdate=!0}return Q.numPlanes=B,Q.numIntersection=0,F}}var hZ=256,eY=3,JX=20,ZW=256,WW=16,QX=3,$X=new m,ZX=new c0;class b7{constructor(J){this._renderer=J,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new cQ(J,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(J,Q=0,$=0.1,Z=100,W={}){let{size:K=256,position:H=$X}=W,Y=this._renderer;this._setSize(K);let X=this._allocateTarget(),U=this._getSourceTarget(!0);if(Q>0)U.texture.mipmapsAutoUpdate=!1;let{autoClear:E,autoClearColor:q,autoClearDepth:N,autoClearStencil:M}=Y,k=J.background;if(Y.autoClear=!0,Y.autoClearColor=!0,Y.autoClearDepth=!0,Y.autoClearStencil=!0,k===null)J.background=Y.getClearColor(ZX);let B=new h8($,Z,U);if(B.position.copy(H),B.update(Y,J),Y.autoClear=E,Y.autoClearColor=q,Y.autoClearDepth=N,Y.autoClearStencil=M,J.background=k,Q>0)U.texture.mipmapsAutoUpdate=!0,this._blur(X,Q);return this._applyPMREM(X),X}fromEquirectangular(J,Q=null){return this._fromTexture(J,Q)}fromCubemap(J,Q=null){return this._fromTexture(J,Q)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){if(this._sourceTarget!==null)this._sourceTarget.dispose();if(this._blurMaterial!==null)this._blurMaterial.dispose();if(this._ggxMaterial!==null)this._ggxMaterial.dispose();if(this._integrationMaterial!==null)this._integrationMaterial.dispose();this._cubeMapGenerator.dispose()}static lodToRoughness(J,Q){return Q>0?1-Math.sqrt(1-J/Q):0}_setSize(J){this._cubeSize=Math.max(hZ,B7(J))}_fromTexture(J,Q){if(J.mapping===g9||J.mapping===_9)this._setSize(J.image.length===0?hZ:J.image[0].width||J.image[0].image.width);else this._setSize(J.image.width/4);let $=Q||this._allocateTarget();return this._cubeMapGenerator.fromTexture(J,this._getSourceTarget()),this._applyPMREM($),$}_allocateTarget(){let J=this._cubeSize,Q=h7(J,!1,!1),$=Math.log2(J)-eY;for(let Z=0;Z<=$;Z++)Q.texture.mipmaps.push({width:J>>Z,height:J>>Z});return Q.texture.name="PMREM",Q.texture.isPMREMTexture=!0,Q}_getSourceTarget(J=!1){let Q=this._cubeSize,$=this._sourceTarget;if($===null||$.width!==Q||J&&$.depthBuffer===!1){if($!==null)$.dispose();this._sourceTarget=h7(Q,!0,J)}return this._sourceTarget}_applyPMREM(J){if(this._ggxMaterial===null)this._ggxMaterial=WX(),this._integrationMaterial=KX();let Q=this._cubeSize,$=J.texture.mipmaps.length-1,Z=this._ggxMaterial.uniforms;Z.envMap.value=this._sourceTarget.texture;let W=this._integrationMaterial.uniforms;W.envMap.value=this._sourceTarget.texture,W.sourceLod.value=Math.log2(Q/WW);for(let K=0;K<=$;K++){let H=b7.lodToRoughness(K,$);if(K>$-QX)W.roughness.value=H,this._cubeMapGenerator.render(J,K,this._integrationMaterial);else{let Y=H>0?Math.log2(Q)+0.5*Math.log2(6/(ZW*Math.pow(H,4)))+0.5:0;Z.roughness.value=H,Z.lodBias.value=Y,this._cubeMapGenerator.render(J,K,this._ggxMaterial)}}}_blur(J,Q){if(this._blurMaterial===null)this._blurMaterial=HX();let $=this._blurMaterial,Z=$.uniforms,W=this._sourceTarget;Z.sigma.value=Math.min(Q,Math.PI)/Math.SQRT2,Z.envMap.value=W.texture,this._cubeMapGenerator.render(J,0,$),Z.envMap.value=J.texture,this._cubeMapGenerator.render(W,0,$)}}function WX(){return k8("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${ZW}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function KX(){return k8("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:WW}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function HX(){return k8("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${JX}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function YX(J){let Q=new WeakMap,$=new WeakMap,Z=null;function W(N,M=!1){if(N===null||N===void 0)return null;if(M)return H(N);return K(N)}function K(N){if(N&&N.isTexture){let M=N.mapping;if(M===C8||M===T8)if(Q.has(N)){let k=Q.get(N).texture;return Y(k,N.mapping)}else{let k=N.image;if(k&&k.height>0){let B=new x7(k.height);return B.fromEquirectangularTexture(J,N),Q.set(N,B),N.addEventListener("dispose",U),Y(B.texture,N.mapping)}else return null}}return N}function H(N){if(N&&N.isTexture&&N.isPMREMTexture!==!0){let M=N.mapping,k=M===C8||M===T8,B=M===g9||M===_9;if(k||B){let F=$.get(N),D=F!==void 0?F.texture.pmremVersion:0;if(N.isRenderTargetTexture&&N.pmremVersion!==D){if(Z===null)Z=new b7(J);return F=k?Z.fromEquirectangular(N,F):Z.fromCubemap(N,F),F.texture.pmremVersion=N.pmremVersion,$.set(N,F),F.texture}else if(F!==void 0)return F.texture;else{let z=N.image;if(k&&z&&z.height>0||B&&z&&X(z)){if(Z===null)Z=new b7(J);return F=k?Z.fromEquirectangular(N):Z.fromCubemap(N),F.texture.pmremVersion=N.pmremVersion,$.set(N,F),N.addEventListener("dispose",E),F.texture}else return null}}}return N}function Y(N,M){if(M===C8)N.mapping=g9;else if(M===T8)N.mapping=_9;return N}function X(N){let M=0,k=6;for(let B=0;B<k;B++)if(N[B]!==void 0)M++;return M===k}function U(N){let M=N.target;M.removeEventListener("dispose",U);let k=Q.get(M);if(k!==void 0)Q.delete(M),k.dispose()}function E(N){let M=N.target;M.removeEventListener("dispose",E);let k=$.get(M);if(k!==void 0)$.delete(M),k.dispose()}function q(){if(Q=new WeakMap,$=new WeakMap,Z!==null)Z.dispose(),Z=null}return{get:W,dispose:q}}function XX(J){let Q={};function $(Z){if(Q[Z]!==void 0)return Q[Z];let W=J.getExtension(Z);return Q[Z]=W,W}return{has:function(Z){return $(Z)!==null},init:function(){$("EXT_color_buffer_float"),$("WEBGL_clip_cull_distance"),$("OES_texture_float_linear"),$("EXT_color_buffer_half_float"),$("WEBGL_multisampled_render_to_texture"),$("WEBGL_render_shared_exponent")},get:function(Z){let W=$(Z);if(W===null)tJ("WebGLRenderer: "+Z+" extension not supported.");return W}}}function UX(J,Q,$,Z){let W={},K=new WeakMap,H=new FinalizationRegistry((k)=>delete W[k]);function Y(k){X(k.target)}function X(k){if(k.index!==null)Q.remove(k.index);for(let F in k.attributes)Q.remove(k.attributes[F]);k.removeEventListener("dispose",Y),delete W[k.id],H.unregister(k);let B=K.get(k);if(B)Q.remove(B),K.delete(k);if(Z.releaseStatesOfGeometry(k),k.isInstancedBufferGeometry===!0)delete k._maxInstanceCount;$.memory.geometries--}function U(k,B){if(W[B.id]!==void 0)return B;return B.addEventListener("dispose",Y),W[B.id]=new WeakRef(B),H.register(B,B.id,B),$.memory.geometries++,B}function E(k){let B=k.attributes;for(let F in B)Q.update(B[F],J.ARRAY_BUFFER)}function q(k){let B=k.index,F=k.attributes.position,D=0;if(F===void 0)return;let z=B!==null?B.count:F.count-1,I=new(F.count>=65535?_7:A7)(Math.ceil(z/3)*6,1),P=I.array;if(B!==null){let G=B.array;D=B.version;for(let L=0,T=0;L<z;L+=3){let g=G[L+0],j=G[L+1],l=G[L+2];P[T++]=g,P[T++]=j,P[T++]=j,P[T++]=l,P[T++]=l,P[T++]=g}}else{D=F.version;for(let G=0,L=0;G<z;G+=3){let T=G+0,g=G+1,j=G+2;P[L++]=T,P[L++]=g,P[L++]=g,P[L++]=j,P[L++]=j,P[L++]=T}}I.version=D;let A=K.get(k);if(A)Q.remove(A);K.set(k,I)}function N(k){let B=K.get(k);if(B){let F=k.index;if(F!==null){if(B.version<F.version)q(k)}}else q(k);return K.get(k)}function M(){for(let k in W){let B=W[k].deref();if(B!==void 0)X(B)}}return{get:U,update:E,getWireframeAttribute:N,dispose:M}}function GX(J,Q,$){let Z;function W(q){Z=q}let K,H;function Y(q){K=q.type,H=q.bytesPerElement}function X(q,N){J.drawElements(Z,N,K,q*H),$.update(N,Z,1)}function U(q,N,M){if(M===0)return;J.drawElementsInstanced(Z,N,K,q*H,M),$.update(N,Z,M)}function E(q,N,M){if(M===0)return;Q.get("WEBGL_multi_draw").multiDrawElementsWEBGL(Z,N,0,K,q,0,M);let B=0;for(let F=0;F<M;F++)B+=N[F];$.update(B,Z,1)}this.setMode=W,this.setIndex=Y,this.render=X,this.renderInstances=U,this.renderMultiDraw=E}function NX(J){let Q={geometries:0,textures:0},$={frame:0,calls:0,triangles:0,points:0,lines:0};function Z(K,H,Y){switch($.calls++,H){case J.TRIANGLES:$.triangles+=Y*(K/3);break;case J.LINES:$.lines+=Y*(K/2);break;case J.LINE_STRIP:$.lines+=Y*(K-1);break;case J.LINE_LOOP:$.lines+=Y*K;break;case J.POINTS:$.points+=Y*K;break;default:w0("WebGLInfo: Unknown draw mode:",H);break}}function W(){$.calls=0,$.triangles=0,$.points=0,$.lines=0}return{memory:Q,render:$,programs:null,autoReset:!0,reset:W,update:Z}}function EX(J,Q,$){let Z=new WeakMap,W=new ZJ;function K(H,Y,X){let U=H.morphTargetInfluences,E=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,q=E!==void 0?E.length:0,N=Z.get(Y);if(N===void 0||N.count!==q){let T=function(){G.dispose(),Z.delete(Y),Y.removeEventListener("dispose",T)};if(N!==void 0)N.texture.dispose();let M=Y.morphAttributes.position!==void 0,k=Y.morphAttributes.normal!==void 0,B=Y.morphAttributes.color!==void 0,F=Y.morphAttributes.position||[],D=Y.morphAttributes.normal||[],z=Y.morphAttributes.color||[],w=0;if(M===!0)w=1;if(k===!0)w=2;if(B===!0)w=3;let I=Y.attributes.position.count*w,P=1;if(I>Q.maxTextureSize)P=Math.ceil(I/Q.maxTextureSize),I=Q.maxTextureSize;let A=new Float32Array(I*P*4*q),G=new z7(A,I,P,q);G.type=Q9,G.needsUpdate=!0;let L=w*4;for(let g=0;g<q;g++){let j=F[g],l=D[g],h=z[g],f=I*P*4*g;for(let s=0;s<j.count;s++){let t=s*L;if(M===!0)W.fromBufferAttribute(j,s),A[f+t+0]=W.x,A[f+t+1]=W.y,A[f+t+2]=W.z,A[f+t+3]=0;if(k===!0)W.fromBufferAttribute(l,s),A[f+t+4]=W.x,A[f+t+5]=W.y,A[f+t+6]=W.z,A[f+t+7]=0;if(B===!0)W.fromBufferAttribute(h,s),A[f+t+8]=W.x,A[f+t+9]=W.y,A[f+t+10]=W.z,A[f+t+11]=h.itemSize===4?W.w:1}}N={count:q,texture:G,size:new d0(I,P)},Z.set(Y,N),Y.addEventListener("dispose",T)}if(H.isInstancedMesh===!0&&H.morphTexture!==null)X.getUniforms().setValue(J,"morphTexture",H.morphTexture,$);else{let M=0;for(let B=0;B<U.length;B++)M+=U[B];let k=Y.morphTargetsRelative?1:1-M;X.getUniforms().setValue(J,"morphTargetBaseInfluence",k),X.getUniforms().setValue(J,"morphTargetInfluences",U)}X.getUniforms().setValue(J,"morphTargetsTexture",N.texture,$),X.getUniforms().setValue(J,"morphTargetsTextureSize",N.size)}return{update:K}}function qX(J,Q,$,Z,W){let K=new WeakMap;function H(U){let E=W.render.frame,q=U.geometry,N=Q.get(U,q);if(K.get(N)!==E)Q.update(N),K.set(N,E);if(U.isInstancedMesh){if(U.hasEventListener("dispose",X)===!1)U.addEventListener("dispose",X);if(K.get(U)!==E){if($.update(U.instanceMatrix,J.ARRAY_BUFFER),U.instanceColor!==null)$.update(U.instanceColor,J.ARRAY_BUFFER);K.set(U,E)}}if(U.isSkinnedMesh){let M=U.skeleton;if(K.get(M)!==E)M.update(),K.set(M,E)}return N}function Y(){K=new WeakMap}function X(U){let E=U.target;if(E.removeEventListener("dispose",X),Z.releaseStatesOfObject(E),$.remove(E.instanceMatrix),E.instanceColor!==null)$.remove(E.instanceColor)}return{update:H,dispose:Y}}var FX={[R6]:"LINEAR_TONE_MAPPING",[M6]:"REINHARD_TONE_MAPPING",[k6]:"CINEON_TONE_MAPPING",[L6]:"ACES_FILMIC_TONE_MAPPING",[B6]:"AGX_TONE_MAPPING",[z6]:"NEUTRAL_TONE_MAPPING",[V6]:"CUSTOM_TONE_MAPPING"};function DX(J,Q,$,Z,W,K){let H=new hJ(Q,$,{type:J,depthBuffer:W,stencilBuffer:K,samples:Z?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),Y=null,X=null,U=null,E=new w9;E.setAttribute("position",new nJ([-1,3,0,-1,-1,0,3,-1,0],3)),E.setAttribute("uv",new nJ([0,2,0,0,2,0],2));let q=new AQ({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),N=new W9(E,q),M=new y7(-1,1,1,-1,0,1),k=null,B=null,F=!1,D,z=null,w=[],I=!1,P=performance.now();this.setSize=function(A,G){if(H.setSize(A,G),Y!==null)Y.setSize(A,G);if(X!==null)X.setSize(A,G);for(let L=0;L<w.length;L++){let T=w[L];if(T.setSize)T.setSize(A,G)}},this.setEffects=function(A){w=A,I=w.length>0&&w[0].isRenderPass===!0;let{width:G,height:L}=H;if(w.length>0&&Y===null)Y=new hJ(G,L,{type:$9,depthBuffer:!1,stencilBuffer:!1}),X=new hJ(G,L,{type:$9,depthBuffer:!1,stencilBuffer:!1});let T=W===!0&&w.some((g)=>g.needsDepthTexture===!0);if(T!==(H.depthTexture!==null)){if(T===!0&&U===null){if(U=new C9(G,L),K===!0)U.format=R9,U.type=p9}H.dispose(),H.depthTexture=T?U:null,H.resolveDepthBuffer=T,H.storeMultisampledDepthBuffer=T}for(let g=0;g<w.length;g++){let j=w[g];if(j.setSize)j.setSize(G,L);if(T&&j.needsDepthTexture===!0&&j.setDepthTexture)j.setDepthTexture(U)}},this.begin=function(A,G){if(F)return!1;if(A.toneMapping===J9&&w.length===0)return!1;if(z=G,G!==null){let{width:L,height:T}=G;if(H.width!==L||H.height!==T)this.setSize(L,T)}if(I===!1)A.setRenderTarget(H);return D=A.toneMapping,A.toneMapping=J9,!0},this.hasRenderPass=function(){return I},this.end=function(A){A.toneMapping=D,F=!0;let G=performance.now(),L=(G-P)/1000;P=G;let T=H,g=Y;for(let j=0;j<w.length;j++){let l=w[j];if(l.enabled===!1)continue;if(l.render(A,g,T,L),l.needsSwap!==!1)T=g,g=g===Y?X:Y}if(k!==A.outputColorSpace||B!==A.toneMapping){if(k=A.outputColorSpace,B=A.toneMapping,q.defines={},m0.getTransfer(k)===t0)q.defines.SRGB_TRANSFER="";let j=FX[B];if(j)q.defines[j]="";q.needsUpdate=!0}q.uniforms.tDiffuse.value=T.texture,A.setRenderTarget(z),A.render(N,M),z=null,F=!1},this.isCompositing=function(){return F},this.dispose=function(){if(H.dispose(),Y!==null)Y.dispose();if(X!==null)X.dispose();if(U!==null)U.dispose();E.dispose(),q.dispose()}}var KW=new zJ,HW=new C9(1,1),YW=new C7(1),XW=new z7,UW=new kQ,GW=new w7,bZ=[],xZ=[],gZ=new Float32Array(16),pZ=new Float32Array(9),mZ=new Float32Array(4);function L8(J,Q,$){let Z=J[0];if(Z<=0||Z>0)return J;let W=Q*$,K=bZ[W];if(K===void 0)K=new Float32Array(W),bZ[W]=K;if(Q!==0){Z.toArray(K,0);for(let H=1,Y=0;H!==Q;++H)Y+=$,J[H].toArray(K,Y)}return K}function EJ(J,Q){if(J.length!==Q.length)return!1;for(let $=0,Z=J.length;$<Z;$++)if(J[$]!==Q[$])return!1;return!0}function qJ(J,Q){for(let $=0,Z=Q.length;$<Z;$++)J[$]=Q[$]}function g7(J,Q){let $=xZ[Q];if($===void 0)$=new Int32Array(Q),xZ[Q]=$;for(let Z=0;Z!==Q;++Z)$[Z]=J.allocateTextureUnit();return $}function OX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1f(this.addr,Q),$[0]=Q}function RX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2f(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2fv(this.addr,Q),qJ($,Q)}}function MX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3f(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else if(Q.r!==void 0){if($[0]!==Q.r||$[1]!==Q.g||$[2]!==Q.b)J.uniform3f(this.addr,Q.r,Q.g,Q.b),$[0]=Q.r,$[1]=Q.g,$[2]=Q.b}else{if(EJ($,Q))return;J.uniform3fv(this.addr,Q),qJ($,Q)}}function kX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4f(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4fv(this.addr,Q),qJ($,Q)}}function LX(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(EJ($,Q))return;J.uniformMatrix2fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,Z))return;mZ.set(Z),J.uniformMatrix2fv(this.addr,!1,mZ),qJ($,Z)}}function VX(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(EJ($,Q))return;J.uniformMatrix3fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,Z))return;pZ.set(Z),J.uniformMatrix3fv(this.addr,!1,pZ),qJ($,Z)}}function BX(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(EJ($,Q))return;J.uniformMatrix4fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,Z))return;gZ.set(Z),J.uniformMatrix4fv(this.addr,!1,gZ),qJ($,Z)}}function zX(J,Q){let $=this.cache;if(Q=Number(Q),$[0]===Q)return;J.uniform1i(this.addr,Q),$[0]=Q}function IX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2i(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2iv(this.addr,Q),qJ($,Q)}}function AX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3i(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(EJ($,Q))return;J.uniform3iv(this.addr,Q),qJ($,Q)}}function _X(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4i(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4iv(this.addr,Q),qJ($,Q)}}function PX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1ui(this.addr,Q),$[0]=Q}function wX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2ui(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2uiv(this.addr,Q),qJ($,Q)}}function CX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3ui(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(EJ($,Q))return;J.uniform3uiv(this.addr,Q),qJ($,Q)}}function TX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4ui(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4uiv(this.addr,Q),qJ($,Q)}}function p7(J){if(J.version===0)J.compareFunction=EQ,J.needsUpdate=!0;return J}function SX(J,Q,$){let Z=this.cache,W=$.allocateTextureUnit();if(Z[0]!==W)J.uniform1i(this.addr,W),Z[0]=W;let K;if(this.type===J.SAMPLER_2D_SHADOW)K=p7(HW);else K=KW;$.setTexture2D(Q||K,W)}function jX(J,Q,$){let Z=this.cache,W=$.allocateTextureUnit();if(Z[0]!==W)J.uniform1i(this.addr,W),Z[0]=W;$.setTexture3D(Q||UW,W)}function yX(J,Q,$){let Z=this.cache,W=$.allocateTextureUnit();if(Z[0]!==W)J.uniform1i(this.addr,W),Z[0]=W;let K;if(this.type===J.SAMPLER_CUBE_SHADOW)K=p7(YW);else K=GW;$.setTextureCube(Q||K,W)}function vX(J,Q,$){let Z=this.cache,W=$.allocateTextureUnit();if(Z[0]!==W)J.uniform1i(this.addr,W),Z[0]=W;$.setTexture2DArray(Q||XW,W)}function fX(J){switch(J){case 5126:return OX;case 35664:return RX;case 35665:return MX;case 35666:return kX;case 35674:return LX;case 35675:return VX;case 35676:return BX;case 5124:case 35670:return zX;case 35667:case 35671:return IX;case 35668:case 35672:return AX;case 35669:case 35673:return _X;case 5125:return PX;case 36294:return wX;case 36295:return CX;case 36296:return TX;case 35678:case 36198:case 36298:case 36306:case 35682:return SX;case 35679:case 36299:case 36307:return jX;case 35680:case 36300:case 36308:case 36293:return yX;case 36289:case 36303:case 36311:case 36292:return vX}}function hX(J,Q){J.uniform1fv(this.addr,Q)}function bX(J,Q){let $=L8(Q,this.size,2);J.uniform2fv(this.addr,$)}function xX(J,Q){let $=L8(Q,this.size,3);J.uniform3fv(this.addr,$)}function gX(J,Q){let $=L8(Q,this.size,4);J.uniform4fv(this.addr,$)}function pX(J,Q){let $=L8(Q,this.size,4);J.uniformMatrix2fv(this.addr,!1,$)}function mX(J,Q){let $=L8(Q,this.size,9);J.uniformMatrix3fv(this.addr,!1,$)}function lX(J,Q){let $=L8(Q,this.size,16);J.uniformMatrix4fv(this.addr,!1,$)}function dX(J,Q){J.uniform1iv(this.addr,Q)}function uX(J,Q){J.uniform2iv(this.addr,Q)}function cX(J,Q){J.uniform3iv(this.addr,Q)}function nX(J,Q){J.uniform4iv(this.addr,Q)}function sX(J,Q){J.uniform1uiv(this.addr,Q)}function iX(J,Q){J.uniform2uiv(this.addr,Q)}function oX(J,Q){J.uniform3uiv(this.addr,Q)}function aX(J,Q){J.uniform4uiv(this.addr,Q)}function rX(J,Q,$){let Z=this.cache,W=Q.length,K=g7($,W);if(!EJ(Z,K))J.uniform1iv(this.addr,K),qJ(Z,K);let H;if(this.type===J.SAMPLER_2D_SHADOW)H=p7(HW);else H=KW;for(let Y=0;Y!==W;++Y)$.setTexture2D(Q[Y]||H,K[Y])}function tX(J,Q,$){let Z=this.cache,W=Q.length,K=g7($,W);if(!EJ(Z,K))J.uniform1iv(this.addr,K),qJ(Z,K);for(let H=0;H!==W;++H)$.setTexture3D(Q[H]||UW,K[H])}function eX(J,Q,$){let Z=this.cache,W=Q.length,K=g7($,W);if(!EJ(Z,K))J.uniform1iv(this.addr,K),qJ(Z,K);let H;if(this.type===J.SAMPLER_CUBE_SHADOW)H=p7(YW);else H=GW;for(let Y=0;Y!==W;++Y)$.setTextureCube(Q[Y]||H,K[Y])}function JU(J,Q,$){let Z=this.cache,W=Q.length,K=g7($,W);if(!EJ(Z,K))J.uniform1iv(this.addr,K),qJ(Z,K);for(let H=0;H!==W;++H)$.setTexture2DArray(Q[H]||XW,K[H])}function QU(J){switch(J){case 5126:return hX;case 35664:return bX;case 35665:return xX;case 35666:return gX;case 35674:return pX;case 35675:return mX;case 35676:return lX;case 5124:case 35670:return dX;case 35667:case 35671:return uX;case 35668:case 35672:return cX;case 35669:case 35673:return nX;case 5125:return sX;case 36294:return iX;case 36295:return oX;case 36296:return aX;case 35678:case 36198:case 36298:case 36306:case 35682:return rX;case 35679:case 36299:case 36307:return tX;case 35680:case 36300:case 36308:case 36293:return eX;case 36289:case 36303:case 36311:case 36292:return JU}}class NW{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.setValue=fX(Q.type)}}class EW{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.size=Q.size,this.setValue=QU(Q.type)}}class qW{constructor(J){this.id=J,this.seq=[],this.map={}}setValue(J,Q,$){let Z=this.seq;for(let W=0,K=Z.length;W!==K;++W){let H=Z[W];H.setValue(J,Q[H.id],$)}}}var lQ=/(\w+)(\])?(\[|\.)?/g;function lZ(J,Q){J.seq.push(Q),J.map[Q.id]=Q}function $U(J,Q,$){let Z=J.name,W=Z.length;lQ.lastIndex=0;while(!0){let K=lQ.exec(Z),H=lQ.lastIndex,Y=K[1],X=K[2]==="]",U=K[3];if(X)Y=Y|0;if(U===void 0||U==="["&&H+2===W){lZ($,U===void 0?new NW(Y,J,Q):new EW(Y,J,Q));break}else{let q=$.map[Y];if(q===void 0)q=new qW(Y),lZ($,q);$=q}}}class g8{constructor(J,Q){this.seq=[],this.map={};let $=J.getProgramParameter(Q,J.ACTIVE_UNIFORMS);for(let K=0;K<$;++K){let H=J.getActiveUniform(Q,K),Y=J.getUniformLocation(Q,H.name);$U(H,Y,this)}let Z=[],W=[];for(let K of this.seq)if(K.type===J.SAMPLER_2D_SHADOW||K.type===J.SAMPLER_CUBE_SHADOW||K.type===J.SAMPLER_2D_ARRAY_SHADOW)Z.push(K);else W.push(K);if(Z.length>0)this.seq=Z.concat(W)}setValue(J,Q,$,Z){let W=this.map[Q];if(W!==void 0)W.setValue(J,$,Z)}setOptional(J,Q,$){let Z=Q[$];if(Z!==void 0)this.setValue(J,$,Z)}static upload(J,Q,$,Z){for(let W=0,K=Q.length;W!==K;++W){let H=Q[W],Y=$[H.id];if(Y.needsUpdate!==!1)H.setValue(J,Y.value,Z)}}static seqWithValue(J,Q){let $=[];for(let Z=0,W=J.length;Z!==W;++Z){let K=J[Z];if(K.id in Q)$.push(K)}return $}}function dZ(J,Q,$){let Z=J.createShader(Q);return J.shaderSource(Z,$),J.compileShader(Z),Z}var ZU=37297,WU=0;function KU(J,Q){let $=J.split(`
`),Z=[],W=Math.max(Q-6,0),K=Math.min(Q+6,$.length);for(let H=W;H<K;H++){let Y=H+1;Z.push(`${Y===Q?">":" "} ${Y}: ${$[H]}`)}return Z.join(`
`)}var uZ=new j0;function HU(J){m0._getMatrix(uZ,m0.workingColorSpace,J);let Q=`mat3( ${uZ.elements.map(($)=>$.toFixed(4))} )`;switch(m0.getTransfer(J)){case UQ:return[Q,"LinearTransferOETF"];case t0:return[Q,"sRGBTransferOETF"];default:return S0("WebGLProgram: Unsupported color space: ",J),[Q,"LinearTransferOETF"]}}function cZ(J,Q,$){let Z=J.getShaderParameter(Q,J.COMPILE_STATUS),K=(J.getShaderInfoLog(Q)||"").trim();if(Z&&K==="")return"";let H=/ERROR: 0:(\d+)/.exec(K);if(H){let Y=parseInt(H[1]);return $.toUpperCase()+`

`+K+`

`+KU(J.getShaderSource(Q),Y)}else return K}function YU(J,Q){let $=HU(Q);return[`vec4 ${J}( vec4 value ) {`,`	return ${$[1]}( vec4( ${$[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var XU={[R6]:"Linear",[M6]:"Reinhard",[k6]:"Cineon",[L6]:"ACESFilmic",[B6]:"AgX",[z6]:"Neutral",[V6]:"Custom"};function UU(J,Q){let $=XU[Q];if($===void 0)return S0("WebGLProgram: Unsupported toneMapping:",Q),"vec3 "+J+"( vec3 color ) { return LinearToneMapping( color ); }";return"vec3 "+J+"( vec3 color ) { return "+$+"ToneMapping( color ); }"}var f7=new m;function GU(){m0.getLuminanceCoefficients(f7);let J=f7.x.toFixed(4),Q=f7.y.toFixed(4),$=f7.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${J}, ${Q}, ${$} );`,"\treturn dot( weights, rgb );","}"].join(`
`)}function NU(J){return[J.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",J.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(x8).join(`
`)}function EU(J){let Q=[];for(let $ in J){let Z=J[$];if(Z===!1)continue;Q.push("#define "+$+" "+Z)}return Q.join(`
`)}function qU(J,Q){let $={},Z=J.getProgramParameter(Q,J.ACTIVE_ATTRIBUTES);for(let W=0;W<Z;W++){let K=J.getActiveAttrib(Q,W),H=K.name,Y=1;if(K.type===J.FLOAT_MAT2)Y=2;if(K.type===J.FLOAT_MAT3)Y=3;if(K.type===J.FLOAT_MAT4)Y=4;$[H]={type:K.type,location:J.getAttribLocation(Q,H),locationSize:Y}}return $}function x8(J){return J!==""}function nZ(J,Q){let $=Q.numSpotLightShadows+Q.numSpotLightMaps-Q.numSpotLightShadowsWithMaps;return J.replace(/NUM_SUN_LIGHTS/g,Q.numSunLights).replace(/NUM_DIR_LIGHTS/g,Q.numDirLights).replace(/NUM_SPOT_LIGHTS/g,Q.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,Q.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,$).replace(/NUM_RECT_AREA_LIGHTS/g,Q.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,Q.numPointLights).replace(/NUM_HEMI_LIGHTS/g,Q.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,Q.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,Q.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,Q.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,Q.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,Q.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,Q.numLightProbeGrids)}function sZ(J,Q){return J.replace(/NUM_CLIPPING_PLANES/g,Q.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,Q.numClippingPlanes-Q.numClipIntersection)}var FU=/^[ \t]*#include +<([\w\d./]+)>/gm;function uQ(J){return J.replace(FU,DU)}function DU(J,Q){let $=h0[Q];if($===void 0)throw Error("THREE.WebGLProgram: Can not resolve #include <"+Q+">");return uQ($)}var OU=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function iZ(J){return J.replace(OU,RU)}function RU(J,Q,$,Z){let W="";for(let K=parseInt(Q);K<parseInt($);K++)W+=Z.replace(/\[\s*i\s*\]/g,"[ "+K+" ]").replace(/UNROLLED_LOOP_INDEX/g,K);return W}function oZ(J){let Q=`precision ${J.precision} float;
	precision ${J.precision} int;
	precision ${J.precision} sampler2D;
	precision ${J.precision} samplerCube;
	precision ${J.precision} sampler3D;
	precision ${J.precision} sampler2DArray;
	precision ${J.precision} sampler2DShadow;
	precision ${J.precision} samplerCubeShadow;
	precision ${J.precision} sampler2DArrayShadow;
	precision ${J.precision} isampler2D;
	precision ${J.precision} isampler3D;
	precision ${J.precision} isamplerCube;
	precision ${J.precision} isampler2DArray;
	precision ${J.precision} usampler2D;
	precision ${J.precision} usampler3D;
	precision ${J.precision} usamplerCube;
	precision ${J.precision} usampler2DArray;
	`;if(J.precision==="highp")Q+=`
#define HIGH_PRECISION`;else if(J.precision==="mediump")Q+=`
#define MEDIUM_PRECISION`;else if(J.precision==="lowp")Q+=`
#define LOW_PRECISION`;return Q}var MU={[P8]:"SHADOWMAP_TYPE_PCF",[E8]:"SHADOWMAP_TYPE_VSM"};function kU(J){return MU[J.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var LU={[_9]:"ENVMAP_MODE_REFRACTION"};function VU(J){if(J.envMap===!1)return"ENVMAP_MODE_REFLECTION";return LU[J.envMapMode]||"ENVMAP_MODE_REFLECTION"}var BU={[ZZ]:"ENVMAP_BLENDING_MULTIPLY",[WZ]:"ENVMAP_BLENDING_MIX",[KZ]:"ENVMAP_BLENDING_ADD"};function zU(J){if(J.envMap===!1)return"ENVMAP_BLENDING_NONE";return BU[J.combine]||"ENVMAP_BLENDING_NONE"}function IU(J,Q,$,Z){let W=J.getContext(),K=$.defines,H=$.vertexShader,Y=$.fragmentShader,X=kU($),U=$.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",E=VU($),q=zU($),N=NU($),M=EU(K),k=W.createProgram(),B,F,D=$.glslVersion?"#version "+$.glslVersion+`
`:"";if($.isRawShaderMaterial){if(B=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,M].filter(x8).join(`
`),B.length>0)B+=`
`;if(F=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,M].filter(x8).join(`
`),F.length>0)F+=`
`}else B=[oZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,M,$.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",$.batching?"#define USE_BATCHING":"",$.batchingColor?"#define USE_BATCHING_COLOR":"",$.instancing?"#define USE_INSTANCING":"",$.instancingColor?"#define USE_INSTANCING_COLOR":"",$.instancingMorph?"#define USE_INSTANCING_MORPH":"",$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.map?"#define USE_MAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+E:"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.displacementMap?"#define USE_DISPLACEMENTMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.mapUv?"#define MAP_UV "+$.mapUv:"",$.alphaMapUv?"#define ALPHAMAP_UV "+$.alphaMapUv:"",$.lightMapUv?"#define LIGHTMAP_UV "+$.lightMapUv:"",$.aoMapUv?"#define AOMAP_UV "+$.aoMapUv:"",$.emissiveMapUv?"#define EMISSIVEMAP_UV "+$.emissiveMapUv:"",$.bumpMapUv?"#define BUMPMAP_UV "+$.bumpMapUv:"",$.normalMapUv?"#define NORMALMAP_UV "+$.normalMapUv:"",$.displacementMapUv?"#define DISPLACEMENTMAP_UV "+$.displacementMapUv:"",$.metalnessMapUv?"#define METALNESSMAP_UV "+$.metalnessMapUv:"",$.roughnessMapUv?"#define ROUGHNESSMAP_UV "+$.roughnessMapUv:"",$.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+$.anisotropyMapUv:"",$.clearcoatMapUv?"#define CLEARCOATMAP_UV "+$.clearcoatMapUv:"",$.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+$.clearcoatNormalMapUv:"",$.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+$.clearcoatRoughnessMapUv:"",$.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+$.diffuseRoughnessMapUv:"",$.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+$.iridescenceMapUv:"",$.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+$.iridescenceThicknessMapUv:"",$.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+$.sheenColorMapUv:"",$.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+$.sheenRoughnessMapUv:"",$.specularMapUv?"#define SPECULARMAP_UV "+$.specularMapUv:"",$.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+$.specularColorMapUv:"",$.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+$.specularIntensityMapUv:"",$.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+$.transmissionMapUv:"",$.thicknessMapUv?"#define THICKNESSMAP_UV "+$.thicknessMapUv:"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexNormals?"#define HAS_NORMAL":"",$.vertexColors?"#define USE_COLOR":"",$.vertexAlphas?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.flatShading?"#define FLAT_SHADED":"",$.skinning?"#define USE_SKINNING":"",$.morphTargets?"#define USE_MORPHTARGETS":"",$.morphNormals&&$.flatShading===!1?"#define USE_MORPHNORMALS":"",$.morphColors?"#define USE_MORPHCOLORS":"",$.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+$.morphTextureStride:"",$.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+$.morphTargetsCount:"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.sizeAttenuation?"#define USE_SIZEATTENUATION":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","\tattribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","\tattribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","\tuniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","\tattribute vec2 uv1;","#endif","#ifdef USE_UV2","\tattribute vec2 uv2;","#endif","#ifdef USE_UV3","\tattribute vec2 uv3;","#endif","#ifdef USE_TANGENT","\tattribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","\tattribute vec4 color;","#elif defined( USE_COLOR )","\tattribute vec3 color;","#endif","#ifdef USE_SKINNING","\tattribute vec4 skinIndex;","\tattribute vec4 skinWeight;","#endif",`
`].filter(x8).join(`
`),F=[oZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,M,$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",$.map?"#define USE_MAP":"",$.matcap?"#define USE_MATCAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+U:"",$.envMap?"#define "+E:"",$.envMap?"#define "+q:"",$.envMapPMREM?"#define ENVMAP_MAX_LOD "+$.envMapMaxLod+".0":"",$.envMapPMREM?"#define ENVMAP_SIZE "+$.envMapSize+".0":"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoat?"#define USE_CLEARCOAT":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.dispersion?"#define USE_DISPERSION":"",$.retroreflection?"#define USE_RETROREFLECTION":"",$.iridescence?"#define USE_IRIDESCENCE":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaTest?"#define USE_ALPHATEST":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.sheen?"#define USE_SHEEN":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexColors||$.instancingColor?"#define USE_COLOR":"",$.vertexAlphas||$.batchingColor?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.gradientMap?"#define USE_GRADIENTMAP":"",$.flatShading?"#define FLAT_SHADED":"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",$.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",$.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",$.toneMapping!==J9?"#define TONE_MAPPING":"",$.toneMapping!==J9?h0.tonemapping_pars_fragment:"",$.toneMapping!==J9?UU("toneMapping",$.toneMapping):"",$.dithering?"#define DITHERING":"",$.opaque?"#define OPAQUE":"",h0.colorspace_pars_fragment,YU("linearToOutputTexel",$.outputColorSpace),GU(),$.useDepthPacking?"#define DEPTH_PACKING "+$.depthPacking:"",`
`].filter(x8).join(`
`);if(H=uQ(H),H=nZ(H,$),H=sZ(H,$),Y=uQ(Y),Y=nZ(Y,$),Y=sZ(Y,$),H=iZ(H),Y=iZ(Y),$.isRawShaderMaterial!==!0)D=`#version 300 es
`,B=[N,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+B,F=["#define varying in",$.glslVersion===qQ?"":"layout(location = 0) out highp vec4 pc_fragColor;",$.glslVersion===qQ?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+F;let z=D+B+H,w=D+F+Y,I=dZ(W,W.VERTEX_SHADER,z),P=dZ(W,W.FRAGMENT_SHADER,w);if(W.attachShader(k,I),W.attachShader(k,P),$.index0AttributeName!==void 0)W.bindAttribLocation(k,0,$.index0AttributeName);else if($.hasPositionAttribute===!0)W.bindAttribLocation(k,0,"position");W.linkProgram(k);function A(g){if(J.debug.checkShaderErrors){let j=W.getProgramInfoLog(k)||"",l=W.getShaderInfoLog(I)||"",h=W.getShaderInfoLog(P)||"",f=j.trim(),s=l.trim(),t=h.trim(),b=!0,J0=!0;if(W.getProgramParameter(k,W.LINK_STATUS)===!1)if(b=!1,typeof J.debug.onShaderError==="function")J.debug.onShaderError(W,k,I,P);else{let c=cZ(W,I,"vertex"),r=cZ(W,P,"fragment");w0("WebGLProgram: Shader Error "+W.getError()+" - VALIDATE_STATUS "+W.getProgramParameter(k,W.VALIDATE_STATUS)+`

Material Name: `+g.name+`
Material Type: `+g.type+`

Program Info Log: `+f+`
`+c+`
`+r)}else if(f!=="")S0("WebGLProgram: Program Info Log:",f);else if(s===""||t==="")J0=!1;if(J0)g.diagnostics={runnable:b,programLog:f,vertexShader:{log:s,prefix:B},fragmentShader:{log:t,prefix:F}}}W.deleteShader(I),W.deleteShader(P),G=new g8(W,k),L=qU(W,k)}let G;this.getUniforms=function(){if(G===void 0)A(this);return G};let L;this.getAttributes=function(){if(L===void 0)A(this);return L};let T=$.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){if(T===!1)T=W.getProgramParameter(k,ZU);return T},this.destroy=function(){Z.releaseStatesOfProgram(this),W.deleteProgram(k),this.program=void 0},this.type=$.shaderType,this.name=$.shaderName,this.id=WU++,this.cacheKey=Q,this.usedTimes=1,this.program=k,this.vertexShader=I,this.fragmentShader=P,this}var AU=0;class FW{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(J,Q,$){let Z=this._getShaderCacheForMaterial(J);if(Z.has(Q)===!1)Z.add(Q),Q.usedTimes++;if(Z.has($)===!1)Z.add($),$.usedTimes++;return this}remove(J){let Q=this.materialCache.get(J);for(let $ of Q)if($.usedTimes--,$.usedTimes===0)this.shaderCache.delete($.code);return this.materialCache.delete(J),this}getVertexShaderStage(J){return this._getShaderStage(J.vertexShader)}getFragmentShaderStage(J){return this._getShaderStage(J.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(J){let Q=this.materialCache,$=Q.get(J);if($===void 0)$=new Set,Q.set(J,$);return $}_getShaderStage(J){let Q=this.shaderCache,$=Q.get(J);if($===void 0)$=new DW(J),Q.set(J,$);return $}}class DW{constructor(J){this.id=AU++,this.code=J,this.usedTimes=0}}function _U(J){return J===l9||J===L7||J===V7}function PU(J,Q,$,Z,W,K){let H=new I7,Y=new FW,X=new Set,U=[],E=new Map,q=Z.logarithmicDepthBuffer,N={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function M(G){if(X.add(G),G===0)return"uv";return`uv${G}`}function k(G,L,T,g,j,l){let h=g.fog,f=j.geometry,s=G.isMeshStandardMaterial||G.isMeshLambertMaterial||G.isMeshPhongMaterial?g.environment:null,t=G.isMeshStandardMaterial||G.isMeshLambertMaterial&&!G.envMap||G.isMeshPhongMaterial&&!G.envMap,b=Q.get(G.envMap||s,t),J0=N[G.type],c=Z.precision;if(G.precision!==null){if(c=Z.getMaxPrecision(G.precision),c!==G.precision)S0("WebGLProgram.getParameters:",G.precision,"not supported, using",c,"instead.")}let r=f.morphAttributes.position||f.morphAttributes.normal||f.morphAttributes.color,V0=r!==void 0?r.length:0,O0=0;if(f.morphAttributes.position!==void 0)O0=1;if(f.morphAttributes.normal!==void 0)O0=2;if(f.morphAttributes.color!==void 0)O0=3;let o,Q0,k0,_0;if(J0){let N0=Y9[J0];o=N0.vertexShader,Q0=N0.fragmentShader}else{o=G.vertexShader,Q0=G.fragmentShader;let N0=Y.getVertexShaderStage(G),b0=Y.getFragmentShaderStage(G);Y.update(G,N0,b0),k0=N0.id,_0=b0.id}let P0=J.getRenderTarget(),L0=J.state.buffers.depth.getReversed(),i0=j.isInstancedMesh===!0,x0=j.isBatchedMesh===!0,v0=!!G.map,QJ=!!G.matcap,n0=!!b,HJ=n0&&b.isPMREMTexture===!0,XJ=!!G.aoMap,OJ=!!G.lightMap,xJ=!!G.bumpMap&&G.wireframe===!1,YJ=!!G.normalMap,RJ=!!G.displacementMap,wJ=!!G.emissiveMap,AJ=!!G.metalnessMap,gJ=!!G.roughnessMap,S=G.anisotropy>0,pJ=G.clearcoat>0,a0=G.diffuseRoughness>0,FJ=G.dispersion>0,U0=G.retroreflectivity>0,e0=G.iridescence>0,C0=G.sheen>0,y0=G.transmission>0,MJ=S&&!!G.anisotropyMap,V=pJ&&!!G.clearcoatMap,O=pJ&&!!G.clearcoatNormalMap,y=pJ&&!!G.clearcoatRoughnessMap,e=a0&&!!G.diffuseRoughnessMap,i=e0&&!!G.iridescenceMap,Z0=e0&&!!G.iridescenceThicknessMap,H0=C0&&!!G.sheenColorMap,d=C0&&!!G.sheenRoughnessMap,n=!!G.specularMap,K0=!!G.specularColorMap,I0=!!G.specularIntensityMap,_=y0&&!!G.transmissionMap,u=y0&&!!G.thicknessMap,a=!!G.gradientMap,$0=!!G.alphaMap,G0=G.alphaTest>0,q0=!!G.alphaHash,D0=!!G.extensions,W0=J9;if(G.toneMapped){if(P0===null||P0.isXRRenderTarget===!0)W0=J.toneMapping}let f0=HJ?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,z0={shaderID:J0,shaderType:G.type,shaderName:G.name,vertexShader:o,fragmentShader:Q0,defines:G.defines,customVertexShaderID:k0,customFragmentShaderID:_0,isRawShaderMaterial:G.isRawShaderMaterial===!0,glslVersion:G.glslVersion,precision:c,batching:x0,batchingColor:x0&&j._colorsTexture!==null,instancing:i0,instancingColor:i0&&j.instanceColor!==null,instancingMorph:i0&&j.morphTexture!==null,outputColorSpace:P0===null?J.outputColorSpace:P0.isXRRenderTarget===!0?P0.texture.colorSpace:m0.workingColorSpace,alphaToCoverage:!!G.alphaToCoverage,map:v0,matcap:QJ,envMap:n0,envMapMode:n0&&b.mapping,envMapPMREM:HJ,envMapMaxLod:HJ?f0.length-1:null,envMapSize:HJ?f0[0].width:null,aoMap:XJ,lightMap:OJ,bumpMap:xJ,normalMap:YJ,displacementMap:RJ,emissiveMap:wJ,normalMapObjectSpace:YJ&&G.normalMapType===OZ,normalMapTangentSpace:YJ&&G.normalMapType===YQ,packedNormalMap:YJ&&G.normalMapType===YQ&&_U(G.normalMap.format),metalnessMap:AJ,roughnessMap:gJ,anisotropy:S,anisotropyMap:MJ,clearcoat:pJ,clearcoatMap:V,clearcoatNormalMap:O,clearcoatRoughnessMap:y,diffuseRoughness:a0,diffuseRoughnessMap:e,dispersion:FJ,retroreflection:U0,iridescence:e0,iridescenceMap:i,iridescenceThicknessMap:Z0,sheen:C0,sheenColorMap:H0,sheenRoughnessMap:d,specularMap:n,specularColorMap:K0,specularIntensityMap:I0,transmission:y0,transmissionMap:_,thicknessMap:u,gradientMap:a,opaque:G.transparent===!1&&G.blending===w8&&G.alphaToCoverage===!1,alphaMap:$0,alphaTest:G0,alphaHash:q0,combine:G.combine,mapUv:v0&&M(G.map.channel),aoMapUv:XJ&&M(G.aoMap.channel),lightMapUv:OJ&&M(G.lightMap.channel),bumpMapUv:xJ&&M(G.bumpMap.channel),normalMapUv:YJ&&M(G.normalMap.channel),displacementMapUv:RJ&&M(G.displacementMap.channel),emissiveMapUv:wJ&&M(G.emissiveMap.channel),metalnessMapUv:AJ&&M(G.metalnessMap.channel),roughnessMapUv:gJ&&M(G.roughnessMap.channel),anisotropyMapUv:MJ&&M(G.anisotropyMap.channel),clearcoatMapUv:V&&M(G.clearcoatMap.channel),clearcoatNormalMapUv:O&&M(G.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:y&&M(G.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:e&&M(G.diffuseRoughnessMap.channel),iridescenceMapUv:i&&M(G.iridescenceMap.channel),iridescenceThicknessMapUv:Z0&&M(G.iridescenceThicknessMap.channel),sheenColorMapUv:H0&&M(G.sheenColorMap.channel),sheenRoughnessMapUv:d&&M(G.sheenRoughnessMap.channel),specularMapUv:n&&M(G.specularMap.channel),specularColorMapUv:K0&&M(G.specularColorMap.channel),specularIntensityMapUv:I0&&M(G.specularIntensityMap.channel),transmissionMapUv:_&&M(G.transmissionMap.channel),thicknessMapUv:u&&M(G.thicknessMap.channel),alphaMapUv:$0&&M(G.alphaMap.channel),vertexTangents:!!f.attributes.tangent&&(YJ||S),vertexNormals:!!f.attributes.normal,vertexColors:G.vertexColors,vertexAlphas:G.vertexColors===!0&&!!f.attributes.color&&f.attributes.color.itemSize===4,pointsUvs:j.isPoints===!0&&!!f.attributes.uv&&(v0||$0),fog:!!h,useFog:G.fog===!0,fogExp2:!!h&&h.isFogExp2,flatShading:G.wireframe===!1&&(G.flatShading===!0||f.attributes.normal===void 0&&YJ===!1&&(G.isMeshLambertMaterial||G.isMeshPhongMaterial||G.isMeshStandardMaterial||G.isMeshPhysicalMaterial)),sizeAttenuation:G.sizeAttenuation===!0,logarithmicDepthBuffer:q,reversedDepthBuffer:L0,skinning:j.isSkinnedMesh===!0,hasPositionAttribute:f.attributes.position!==void 0,morphTargets:f.morphAttributes.position!==void 0,morphNormals:f.morphAttributes.normal!==void 0,morphColors:f.morphAttributes.color!==void 0,morphTargetsCount:V0,morphTextureStride:O0,numSunLights:L.sun.length,numDirLights:L.directional.length,numPointLights:L.point.length,numSpotLights:L.spot.length,numSpotLightMaps:L.spotLightMap.length,numRectAreaLights:L.rectArea.length,numHemiLights:L.hemi.length,numSunLightShadows:L.sunShadowMap.length,numDirLightShadows:L.directionalShadowMap.length,numPointLightShadows:L.pointShadowMap.length,numSpotLightShadows:L.spotShadowMap.length,numSpotLightShadowsWithMaps:L.numSpotLightShadowsWithMaps,numLightProbeGrids:l.filter((N0)=>N0.texture!==null).length,numClippingPlanes:K.numPlanes,numClipIntersection:K.numIntersection,dithering:G.dithering,shadowMapEnabled:J.shadowMap.enabled&&T.length>0,shadowMapType:J.shadowMap.type,toneMapping:W0,decodeVideoTexture:v0&&G.map.isVideoTexture===!0&&m0.getTransfer(G.map.colorSpace)===t0,decodeVideoTextureEmissive:wJ&&G.emissiveMap.isVideoTexture===!0&&m0.getTransfer(G.emissiveMap.colorSpace)===t0,premultipliedAlpha:G.premultipliedAlpha,doubleSided:G.side===eJ,flipSided:G.side===PJ,useDepthPacking:G.depthPacking>=0,depthPacking:G.depthPacking||0,index0AttributeName:G.index0AttributeName,extensionClipCullDistance:D0&&G.extensions.clipCullDistance===!0&&$.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(D0&&G.extensions.multiDraw===!0||x0)&&$.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:$.has("KHR_parallel_shader_compile"),customProgramCacheKey:G.customProgramCacheKey()};return z0.vertexUv1s=X.has(1),z0.vertexUv2s=X.has(2),z0.vertexUv3s=X.has(3),X.clear(),z0}function B(G){let L=[];if(G.shaderID)L.push(G.shaderID);else L.push(G.customVertexShaderID),L.push(G.customFragmentShaderID);if(G.defines!==void 0)for(let T in G.defines)L.push(T),L.push(G.defines[T]);if(G.isRawShaderMaterial===!1)F(L,G),D(L,G);return L.push(G.customProgramCacheKey),L.join()}function F(G,L){G.push(L.precision),G.push(L.outputColorSpace),G.push(L.envMapMode),G.push(L.envMapPMREM),G.push(L.envMapMaxLod),G.push(L.envMapSize),G.push(L.mapUv),G.push(L.alphaMapUv),G.push(L.lightMapUv),G.push(L.aoMapUv),G.push(L.bumpMapUv),G.push(L.normalMapUv),G.push(L.displacementMapUv),G.push(L.emissiveMapUv),G.push(L.metalnessMapUv),G.push(L.roughnessMapUv),G.push(L.anisotropyMapUv),G.push(L.clearcoatMapUv),G.push(L.clearcoatNormalMapUv),G.push(L.clearcoatRoughnessMapUv),G.push(L.diffuseRoughnessMapUv),G.push(L.iridescenceMapUv),G.push(L.iridescenceThicknessMapUv),G.push(L.sheenColorMapUv),G.push(L.sheenRoughnessMapUv),G.push(L.specularMapUv),G.push(L.specularColorMapUv),G.push(L.specularIntensityMapUv),G.push(L.transmissionMapUv),G.push(L.thicknessMapUv),G.push(L.combine),G.push(L.fogExp2),G.push(L.sizeAttenuation),G.push(L.morphTargetsCount),G.push(L.numSunLights),G.push(L.numDirLights),G.push(L.numPointLights),G.push(L.numSpotLights),G.push(L.numSpotLightMaps),G.push(L.numHemiLights),G.push(L.numRectAreaLights),G.push(L.numSunLightShadows),G.push(L.numDirLightShadows),G.push(L.numPointLightShadows),G.push(L.numSpotLightShadows),G.push(L.numSpotLightShadowsWithMaps),G.push(L.numLightProbeGrids),G.push(L.shadowMapType),G.push(L.toneMapping),G.push(L.numClippingPlanes),G.push(L.numClipIntersection),G.push(L.depthPacking)}function D(G,L){if(H.disableAll(),L.instancing)H.enable(0);if(L.instancingColor)H.enable(1);if(L.instancingMorph)H.enable(2);if(L.matcap)H.enable(3);if(L.envMap)H.enable(4);if(L.normalMapObjectSpace)H.enable(5);if(L.normalMapTangentSpace)H.enable(6);if(L.clearcoat)H.enable(7);if(L.iridescence)H.enable(8);if(L.alphaTest)H.enable(9);if(L.vertexColors)H.enable(10);if(L.vertexAlphas)H.enable(11);if(L.vertexUv1s)H.enable(12);if(L.vertexUv2s)H.enable(13);if(L.vertexUv3s)H.enable(14);if(L.vertexTangents)H.enable(15);if(L.anisotropy)H.enable(16);if(L.alphaHash)H.enable(17);if(L.batching)H.enable(18);if(L.dispersion)H.enable(19);if(L.retroreflection)H.enable(24);if(L.diffuseRoughness)H.enable(25);if(L.batchingColor)H.enable(20);if(L.gradientMap)H.enable(21);if(L.packedNormalMap)H.enable(22);if(L.vertexNormals)H.enable(23);if(G.push(H.mask),H.disableAll(),L.fog)H.enable(0);if(L.useFog)H.enable(1);if(L.flatShading)H.enable(2);if(L.logarithmicDepthBuffer)H.enable(3);if(L.reversedDepthBuffer)H.enable(4);if(L.skinning)H.enable(5);if(L.morphTargets)H.enable(6);if(L.morphNormals)H.enable(7);if(L.morphColors)H.enable(8);if(L.premultipliedAlpha)H.enable(9);if(L.shadowMapEnabled)H.enable(10);if(L.doubleSided)H.enable(11);if(L.flipSided)H.enable(12);if(L.useDepthPacking)H.enable(13);if(L.dithering)H.enable(14);if(L.transmission)H.enable(15);if(L.sheen)H.enable(16);if(L.opaque)H.enable(17);if(L.pointsUvs)H.enable(18);if(L.decodeVideoTexture)H.enable(19);if(L.decodeVideoTextureEmissive)H.enable(20);if(L.alphaToCoverage)H.enable(21);if(L.numLightProbeGrids>0)H.enable(22);if(L.hasPositionAttribute)H.enable(23);G.push(H.mask)}function z(G){let L=N[G.type],T;if(L){let g=Y9[L];T=wZ.clone(g.uniforms)}else T=G.uniforms;return T}function w(G,L){let T=E.get(L);if(T!==void 0)++T.usedTimes;else T=new IU(J,L,G,W),U.push(T),E.set(L,T);return T}function I(G){if(--G.usedTimes===0){let L=U.indexOf(G);U[L]=U[U.length-1],U.pop(),E.delete(G.cacheKey),G.destroy()}}function P(G){Y.remove(G)}function A(){Y.dispose()}return{getParameters:k,getProgramCacheKey:B,getUniforms:z,acquireProgram:w,releaseProgram:I,releaseShaderCache:P,programs:U,dispose:A}}function wU(){let J=new WeakMap;function Q(H){return J.has(H)}function $(H){let Y=J.get(H);if(Y===void 0)Y={},J.set(H,Y);return Y}function Z(H){J.delete(H)}function W(H,Y,X){J.get(H)[Y]=X}function K(){J=new WeakMap}return{has:Q,get:$,remove:Z,update:W,dispose:K}}function CU(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.material.id!==Q.material.id)return J.material.id-Q.material.id;else if(J.materialVariant!==Q.materialVariant)return J.materialVariant-Q.materialVariant;else if(J.z!==Q.z)return J.z-Q.z;else return J.id-Q.id}function aZ(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.z!==Q.z)return Q.z-J.z;else return J.id-Q.id}function rZ(){let J=[],Q=0,$=[],Z=[],W=[];function K(){Q=0,$.length=0,Z.length=0,W.length=0}function H(N){let M=0;if(N.isInstancedMesh)M+=2;if(N.isSkinnedMesh)M+=1;return M}function Y(N,M,k,B,F,D){let z=J[Q];if(z===void 0)z={id:N.id,object:N,geometry:M,material:k,materialVariant:H(N),groupOrder:B,renderOrder:N.renderOrder,z:F,group:D},J[Q]=z;else z.id=N.id,z.object=N,z.geometry=M,z.material=k,z.materialVariant=H(N),z.groupOrder=B,z.renderOrder=N.renderOrder,z.z=F,z.group=D;return Q++,z}function X(N,M,k,B,F,D,z){if(z.reversedDepth===!0)F=-F;let w=Y(N,M,k,B,F,D);if(k.transmission>0)Z.push(w);else if(k.transparent===!0)W.push(w);else $.push(w)}function U(N,M,k,B,F,D){let z=Y(N,M,k,B,F,D);if(k.transmission>0)Z.unshift(z);else if(k.transparent===!0)W.unshift(z);else $.unshift(z)}function E(N,M){if($.length>1)$.sort(N||CU);if(Z.length>1)Z.sort(M||aZ);if(W.length>1)W.sort(M||aZ)}function q(){for(let N=Q,M=J.length;N<M;N++){let k=J[N];if(k.id===null)break;k.id=null,k.object=null,k.geometry=null,k.material=null,k.group=null}}return{opaque:$,transmissive:Z,transparent:W,init:K,push:X,unshift:U,finish:q,sort:E}}function TU(){let J=new WeakMap;function Q(Z,W){let K=J.get(Z),H;if(K===void 0)H=new rZ,J.set(Z,[H]);else if(W>=K.length)H=new rZ,K.push(H);else H=K[W];return H}function $(){J=new WeakMap}return{get:Q,dispose:$}}function SU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={direction:new m,color:new c0};break;case"SpotLight":$={position:new m,direction:new m,color:new c0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":$={position:new m,color:new c0,distance:0,decay:0};break;case"HemisphereLight":$={direction:new m,skyColor:new c0,groundColor:new c0};break;case"RectAreaLight":$={color:new c0,position:new m,halfWidth:new m,halfHeight:new m};break}return J[Q.id]=$,$}}}function jU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new d0};break;case"SpotLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new d0};break;case"PointLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new d0,shadowCameraNear:1,shadowCameraFar:1000};break}return J[Q.id]=$,$}}}var yU=0;function vU(J,Q){return(Q.castShadow?2:0)-(J.castShadow?2:0)+(Q.map?1:0)-(J.map?1:0)}function fU(J){let Q=new SU,$=jU(),Z={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},W=new m,K=new KJ,H=new KJ;function Y(U){let E=0,q=0,N=0,M=0,k=0,B=0,F=0,D=0,z=0,w=0,I=0,P=0,A=0,G=0,L=0,T=0;U.sort(vU);for(let j=0,l=U.length;j<l;j++){let h=U[j],f=h.color,s=h.intensity,t=h.distance,b=null;if(h.shadow&&h.shadow.map)if(h.shadow.map.texture.format===l9)b=h.shadow.map.texture;else b=h.shadow.map.depthTexture||h.shadow.map.texture;if(h.isAmbientLight)E+=f.r*s,q+=f.g*s,N+=f.b*s;else if(h.isSunLight){let J0=Q.get(h);if(J0.color.copy(h.color).multiplyScalar(h.intensity),h.castShadow){let c=h.shadow,r=$.get(h);r.shadowIntensity=c.intensity,r.shadowBias=c.bias,r.shadowNormalBias=c.normalBias,r.shadowRadius=c.radius,r.shadowMapSize.copy(c.mapSize).multiply(c.getFrameExtents()),Z.sunShadow[k]=r,Z.sunShadowMap[k]=b;let V0=c.getViewportCount();for(let O0=0;O0<V0;O0++)Z.sunShadowMatrix[B+O0]=c.getMatrix(O0),Z.sunShadowCascade[B+O0]=c._cascadeData[O0];B+=V0,k++}Z.sun[M]=J0,M++}else if(h.isDirectionalLight){let J0=Q.get(h);if(J0.color.copy(h.color).multiplyScalar(h.intensity),h.castShadow){let c=h.shadow,r=$.get(h);r.shadowIntensity=c.intensity,r.shadowBias=c.bias,r.shadowNormalBias=c.normalBias,r.shadowRadius=c.radius,r.shadowMapSize=c.mapSize,Z.directionalShadow[F]=r,Z.directionalShadowMap[F]=b,Z.directionalShadowMatrix[F]=h.shadow.matrix,P++}Z.directional[F]=J0,F++}else if(h.isSpotLight){let J0=Q.get(h);J0.position.setFromMatrixPosition(h.matrixWorld),J0.color.copy(f).multiplyScalar(s),J0.distance=t,J0.coneCos=Math.cos(h.angle),J0.penumbraCos=Math.cos(h.angle*(1-h.penumbra)),J0.decay=h.decay,Z.spot[z]=J0;let c=h.shadow;if(h.map){if(Z.spotLightMap[L]=h.map,L++,c.updateMatrices(h),h.castShadow)T++}if(Z.spotLightMatrix[z]=c.matrix,h.castShadow){let r=$.get(h);r.shadowIntensity=c.intensity,r.shadowBias=c.bias,r.shadowNormalBias=c.normalBias,r.shadowRadius=c.radius,r.shadowMapSize=c.mapSize,Z.spotShadow[z]=r,Z.spotShadowMap[z]=b,G++}z++}else if(h.isRectAreaLight){let J0=Q.get(h);J0.color.copy(f).multiplyScalar(s),J0.halfWidth.set(h.width*0.5,0,0),J0.halfHeight.set(0,h.height*0.5,0),Z.rectArea[w]=J0,w++}else if(h.isPointLight){let J0=Q.get(h);if(J0.color.copy(h.color).multiplyScalar(h.intensity),J0.distance=h.distance,J0.decay=h.decay,h.castShadow){let c=h.shadow,r=$.get(h);r.shadowIntensity=c.intensity,r.shadowBias=c.bias,r.shadowNormalBias=c.normalBias,r.shadowRadius=c.radius,r.shadowMapSize=c.mapSize,r.shadowCameraNear=c.camera.near,r.shadowCameraFar=c.camera.far,Z.pointShadow[D]=r,Z.pointShadowMap[D]=b,Z.pointShadowMatrix[D]=h.shadow.matrix,A++}Z.point[D]=J0,D++}else if(h.isHemisphereLight){let J0=Q.get(h);J0.skyColor.copy(h.color).multiplyScalar(s),J0.groundColor.copy(h.groundColor).multiplyScalar(s),Z.hemi[I]=J0,I++}}if(w>0)if(J.has("OES_texture_float_linear")===!0)Z.rectAreaLTC1=E0.LTC_FLOAT_1,Z.rectAreaLTC2=E0.LTC_FLOAT_2;else Z.rectAreaLTC1=E0.LTC_HALF_1,Z.rectAreaLTC2=E0.LTC_HALF_2;Z.ambient[0]=E,Z.ambient[1]=q,Z.ambient[2]=N;let g=Z.hash;if(g.sunLength!==M||g.directionalLength!==F||g.pointLength!==D||g.spotLength!==z||g.rectAreaLength!==w||g.hemiLength!==I||g.numSunShadows!==k||g.numDirectionalShadows!==P||g.numPointShadows!==A||g.numSpotShadows!==G||g.numSpotMaps!==L)Z.sun.length=M,Z.directional.length=F,Z.spot.length=z,Z.rectArea.length=w,Z.point.length=D,Z.hemi.length=I,Z.sunShadow.length=k,Z.sunShadowMap.length=k,Z.sunShadowMatrix.length=B,Z.sunShadowCascade.length=B,Z.directionalShadow.length=P,Z.directionalShadowMap.length=P,Z.directionalShadowMatrix.length=P,Z.pointShadow.length=A,Z.pointShadowMap.length=A,Z.pointShadowMatrix.length=A,Z.spotShadow.length=G,Z.spotShadowMap.length=G,Z.spotLightMatrix.length=G+L-T,Z.spotLightMap.length=L,Z.numSpotLightShadowsWithMaps=T,g.sunLength=M,g.directionalLength=F,g.pointLength=D,g.spotLength=z,g.rectAreaLength=w,g.hemiLength=I,g.numSunShadows=k,g.numDirectionalShadows=P,g.numPointShadows=A,g.numSpotShadows=G,g.numSpotMaps=L,Z.version=yU++}function X(U,E){let q=0,N=0,M=0,k=0,B=0,F=0,D=E.matrixWorldInverse;for(let z=0,w=U.length;z<w;z++){let I=U[z];if(I.isSunLight){let P=Z.sun[q];P.direction.setFromMatrixPosition(I.matrixWorld),P.direction.transformDirection(D),q++}else if(I.isDirectionalLight){let P=Z.directional[N];P.direction.setFromMatrixPosition(I.matrixWorld),W.setFromMatrixPosition(I.target.matrixWorld),P.direction.sub(W),P.direction.transformDirection(D),N++}else if(I.isSpotLight){let P=Z.spot[k];P.position.setFromMatrixPosition(I.matrixWorld),P.position.applyMatrix4(D),P.direction.setFromMatrixPosition(I.matrixWorld),W.setFromMatrixPosition(I.target.matrixWorld),P.direction.sub(W),P.direction.transformDirection(D),k++}else if(I.isRectAreaLight){let P=Z.rectArea[B];P.position.setFromMatrixPosition(I.matrixWorld),P.position.applyMatrix4(D),H.identity(),K.copy(I.matrixWorld),K.premultiply(D),H.extractRotation(K),P.halfWidth.set(I.width*0.5,0,0),P.halfHeight.set(0,I.height*0.5,0),P.halfWidth.applyMatrix4(H),P.halfHeight.applyMatrix4(H),B++}else if(I.isPointLight){let P=Z.point[M];P.position.setFromMatrixPosition(I.matrixWorld),P.position.applyMatrix4(D),M++}else if(I.isHemisphereLight){let P=Z.hemi[F];P.direction.setFromMatrixPosition(I.matrixWorld),P.direction.transformDirection(D),F++}}}return{setup:Y,setupView:X,state:Z}}function tZ(J){let Q=new fU(J),$=[],Z=[],W=[];function K(q){E.camera=q,$.length=0,Z.length=0,W.length=0}function H(q){if(q.isLightProbeGrid)W.push(q);else $.push(q)}function Y(q){Z.push(q)}function X(){Q.setup($),W.sort((q,N)=>q.priority-N.priority||q.id-N.id)}function U(q){Q.setupView($,q)}let E={lightsArray:$,shadowsArray:Z,lightProbeGridArray:W,camera:null,lights:Q,transmissionRenderTarget:{},textureUnits:0};return{init:K,state:E,setupLights:X,setupLightsView:U,pushLight:H,pushShadow:Y}}function hU(J){let Q=new WeakMap;function $(W,K=0){let H=Q.get(W),Y;if(H===void 0)Y=new tZ(J),Q.set(W,[Y]);else if(K>=H.length)Y=new tZ(J),H.push(Y);else Y=H[K];return Y}function Z(){Q=new WeakMap}return{get:$,dispose:Z}}var bU=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,xU=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,gU=[new m(1,0,0),new m(-1,0,0),new m(0,1,0),new m(0,-1,0),new m(0,0,1),new m(0,0,-1)],pU=[new m(0,-1,0),new m(0,-1,0),new m(0,0,1),new m(0,0,-1),new m(0,-1,0),new m(0,-1,0)],eZ=new KJ,b8=new m,dQ=new m;function mU(J,Q,$){let Z=new N8,W=new d0,K=new d0,H=new ZJ,Y=new _Q,X=new PQ,U={},E=$.maxTextureSize,q={[q8]:PJ,[PJ]:q8,[eJ]:eJ},N=new K9({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new d0},radius:{value:4}},vertexShader:bU,fragmentShader:xU}),M=N.clone();M.defines.HORIZONTAL_PASS=1;let k=new w9;k.setAttribute("position",new D9(new Float32Array([-1,-1,0.5,3,-1,0.5,-1,3,0.5]),3));let B=new W9(k,N),F=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=P8;let D=this.type;this.render=function(A,G,L){if(F.enabled===!1)return;if(F.autoUpdate===!1&&F.needsUpdate===!1)return;if(A.length===0)return;if(this.type===C$)S0("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=P8;let T=J.getRenderTarget(),g=J.getActiveCubeFace(),j=J.getActiveMipmapLevel(),l=J.state;if(l.setBlending(x9),l.buffers.depth.getReversed()===!0)l.buffers.color.setClear(0,0,0,0);else l.buffers.color.setClear(1,1,1,1);l.buffers.depth.setTest(!0),l.setScissorTest(!1);let h=D!==this.type;if(h)G.traverse(function(f){if(f.material)if(Array.isArray(f.material))f.material.forEach((s)=>s.needsUpdate=!0);else f.material.needsUpdate=!0});for(let f=0,s=A.length;f<s;f++){let t=A[f],b=t.shadow;if(b===void 0){S0("WebGLShadowMap:",t,"has no shadow.");continue}if(b.autoUpdate===!1&&b.needsUpdate===!1)continue;W.copy(b.mapSize);let J0=b.getFrameExtents();if(W.multiply(J0),K.copy(b.mapSize),W.x>E||W.y>E){if(W.x>E)K.x=Math.floor(E/J0.x),W.x=K.x*J0.x,b.mapSize.x=K.x;if(W.y>E)K.y=Math.floor(E/J0.y),W.y=K.y*J0.y,b.mapSize.y=K.y}let c=J.state.buffers.depth.getReversed();if(b.camera._reversedDepth=c,b.map===null||h===!0){if(b.map!==null){if(b.map.depthTexture!==null)b.map.depthTexture.dispose(),b.map.depthTexture=null;b.map.dispose()}if(this.type===E8){if(t.isPointLight){S0("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}b.map=new hJ(W.x,W.y,{format:l9,type:$9,minFilter:fJ,magFilter:fJ,generateMipmaps:!1}),b.map.texture.name=t.name+".shadowMap",b.map.depthTexture=new C9(W.x,W.y,Q9),b.map.depthTexture.name=t.name+".shadowMapDepth",b.map.depthTexture.format=m9,b.map.depthTexture.compareFunction=null,b.map.depthTexture.minFilter=SJ,b.map.depthTexture.magFilter=SJ}else{if(t.isPointLight)b.map=new x7(W.x),b.map.depthTexture=new C7(W.x,P9);else b.map=new hJ(W.x,W.y),b.map.depthTexture=new C9(W.x,W.y,P9);if(b.map.depthTexture.name=t.name+".shadowMap",b.map.depthTexture.format=m9,this.type===P8)b.map.depthTexture.compareFunction=c?NQ:GQ,b.map.depthTexture.minFilter=fJ,b.map.depthTexture.magFilter=fJ;else b.map.depthTexture.compareFunction=null,b.map.depthTexture.minFilter=SJ,b.map.depthTexture.magFilter=SJ}b.camera.updateProjectionMatrix()}if(b.map.isWebGLCubeRenderTarget!==!0&&(b.map.width!==W.x||b.map.height!==W.y))b.map.setSize(W.x,W.y);let r=b.map.isWebGLCubeRenderTarget?6:b.getViewportCount();if(t.isPointLight!==!0)b.updateMatrices(t,L);let V0=(b.camera.layers.mask&4294967294)!==0?b.camera.layers:L.layers;for(let O0=0;O0<r;O0++){let o=b.getCamera(O0);if(t.isPointLight){let{camera:Q0,matrix:k0}=b,_0=t.distance||Q0.far;if(_0!==Q0.far)Q0.far=_0,Q0.updateProjectionMatrix();b8.setFromMatrixPosition(t.matrixWorld),Q0.position.copy(b8),dQ.copy(Q0.position),dQ.add(gU[O0]),Q0.up.copy(pU[O0]),Q0.lookAt(dQ),Q0.updateMatrixWorld(),k0.makeTranslation(-b8.x,-b8.y,-b8.z),eZ.multiplyMatrices(Q0.projectionMatrix,Q0.matrixWorldInverse),b._frustum.setFromProjectionMatrix(eZ,Q0.coordinateSystem,Q0.reversedDepth)}if(b.map.isWebGLCubeRenderTarget)J.setRenderTarget(b.map,O0),J.clear();else{if(O0===0)J.setRenderTarget(b.map),J.clear();let Q0=b.getViewport(O0);H.set(K.x*Q0.x,K.y*Q0.y,K.x*Q0.z,K.y*Q0.w),l.viewport(H)}Z=b.getFrustum(O0),I(G,L,o,t,V0,this.type)}if(b.isPointLightShadow!==!0&&this.type===E8)z(b,L);b.needsUpdate=!1}D=this.type,F.needsUpdate=!1,J.setRenderTarget(T,g,j)};function z(A,G){let L=Q.update(B);if(N.defines.VSM_SAMPLES!==A.blurSamples)N.defines.VSM_SAMPLES=A.blurSamples,M.defines.VSM_SAMPLES=A.blurSamples,N.needsUpdate=!0,M.needsUpdate=!0;if(A.mapPass===null)A.mapPass=new hJ(W.x,W.y,{format:l9,type:$9});else if(A.mapPass.width!==A.map.width||A.mapPass.height!==A.map.height)A.mapPass.setSize(A.map.width,A.map.height);N.uniforms.shadow_pass.value=A.map.depthTexture,N.uniforms.resolution.value.set(A.map.width,A.map.height),N.uniforms.radius.value=A.radius,J.setRenderTarget(A.mapPass),J.clear(),J.renderBufferDirect(G,null,L,N,B,null),M.uniforms.shadow_pass.value=A.mapPass.texture,M.uniforms.resolution.value.set(A.map.width,A.map.height),M.uniforms.radius.value=A.radius,J.setRenderTarget(A.map),J.clear(),J.renderBufferDirect(G,null,L,M,B,null)}function w(A,G,L,T){let g=null,j=L.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(j!==void 0)g=j;else if(g=L.isPointLight===!0?X:Y,J.localClippingEnabled&&G.clipShadows===!0&&Array.isArray(G.clippingPlanes)&&G.clippingPlanes.length!==0||G.displacementMap&&G.displacementScale!==0||G.alphaMap&&G.alphaTest>0||G.map&&G.alphaTest>0||G.alphaToCoverage===!0){let l=g.uuid,h=G.uuid,f=U[l];if(f===void 0)f={},U[l]=f;let s=f[h];if(s===void 0)s=g.clone(),f[h]=s,G.addEventListener("dispose",P);g=s}if(g.visible=G.visible,g.wireframe=G.wireframe,T===E8)g.side=G.shadowSide!==null?G.shadowSide:G.side;else g.side=G.shadowSide!==null?G.shadowSide:q[G.side];if(g.alphaMap=G.alphaMap,g.alphaTest=G.alphaToCoverage===!0?0.5:G.alphaTest,g.map=G.map,g.clipShadows=G.clipShadows,g.clippingPlanes=G.clippingPlanes,g.clipIntersection=G.clipIntersection,g.displacementMap=G.displacementMap,g.displacementScale=G.displacementScale,g.displacementBias=G.displacementBias,g.wireframeLinewidth=G.wireframeLinewidth,g.linewidth=G.linewidth,L.isPointLight===!0&&g.isMeshDistanceMaterial===!0){let l=J.properties.get(g);l.light=L}return g}function I(A,G,L,T,g,j){if(A.visible===!1)return;if(A.layers.test(g)&&(A.isMesh||A.isLine||A.isPoints)){if((A.castShadow||A.receiveShadow&&j===E8)&&(!A.frustumCulled||A.intersectsFrustum(Z))){A.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,A.matrixWorld);let f=Q.update(A),s=A.material;if(Array.isArray(s)){let t=f.groups;for(let b=0,J0=t.length;b<J0;b++){let c=t[b],r=s[c.materialIndex];if(r&&r.visible){let V0=w(A,r,T,j);A.onBeforeShadow(J,A,G,L,f,V0,c),J.renderBufferDirect(L,null,f,V0,A,c),A.onAfterShadow(J,A,G,L,f,V0,c)}}}else if(s.visible){let t=w(A,s,T,j);A.onBeforeShadow(J,A,G,L,f,t,null),J.renderBufferDirect(L,null,f,t,A,null),A.onAfterShadow(J,A,G,L,f,t,null)}}}let h=A.children;for(let f=0,s=h.length;f<s;f++)I(h[f],G,L,T,g,j)}function P(A){A.target.removeEventListener("dispose",P);for(let L in U){let T=U[L],g=A.target.uuid;if(g in T)T[g].dispose(),delete T[g]}}}function lU(J,Q){function $(){let _=!1,u=new ZJ,a=null,$0=new ZJ(0,0,0,0);return{setMask:function(G0){if(a!==G0&&!_)J.colorMask(G0,G0,G0,G0),a=G0},setLocked:function(G0){_=G0},setClear:function(G0,q0,D0,W0,f0){if(f0===!0)G0*=W0,q0*=W0,D0*=W0;if(u.set(G0,q0,D0,W0),$0.equals(u)===!1)J.clearColor(G0,q0,D0,W0),$0.copy(u)},reset:function(){_=!1,a=null,$0.set(-1,0,0,0)}}}function Z(){let _=!1,u=!1,a=null,$0=null,G0=null;return{setReversed:function(q0){if(u!==q0){let D0=Q.get("EXT_clip_control");if(q0)D0.clipControlEXT(D0.LOWER_LEFT_EXT,D0.ZERO_TO_ONE_EXT);else D0.clipControlEXT(D0.LOWER_LEFT_EXT,D0.NEGATIVE_ONE_TO_ONE_EXT);u=q0;let W0=G0;G0=null,this.setClear(W0)}},getReversed:function(){return u},setTest:function(q0){if(q0)L0(J.DEPTH_TEST);else i0(J.DEPTH_TEST)},setMask:function(q0){if(a!==q0&&!_)J.depthMask(q0),a=q0},setFunc:function(q0){if(u)q0=_Z[q0];if($0!==q0){switch(q0){case a$:J.depthFunc(J.NEVER);break;case r$:J.depthFunc(J.ALWAYS);break;case t$:J.depthFunc(J.LESS);break;case O6:J.depthFunc(J.LEQUAL);break;case e$:J.depthFunc(J.EQUAL);break;case JZ:J.depthFunc(J.GEQUAL);break;case QZ:J.depthFunc(J.GREATER);break;case $Z:J.depthFunc(J.NOTEQUAL);break;default:J.depthFunc(J.LEQUAL)}$0=q0}},setLocked:function(q0){_=q0},setClear:function(q0){if(G0!==q0){if(G0=q0,u)q0=1-q0;J.clearDepth(q0)}},reset:function(){_=!1,a=null,$0=null,G0=null,u=!1}}}function W(){let _=!1,u=null,a=null,$0=null,G0=null,q0=null,D0=null,W0=null,f0=null;return{setTest:function(z0){if(!_)if(z0)L0(J.STENCIL_TEST);else i0(J.STENCIL_TEST)},setMask:function(z0){if(u!==z0&&!_)J.stencilMask(z0),u=z0},setFunc:function(z0,N0,b0){if(a!==z0||$0!==N0||G0!==b0)J.stencilFunc(z0,N0,b0),a=z0,$0=N0,G0=b0},setOp:function(z0,N0,b0){if(q0!==z0||D0!==N0||W0!==b0)J.stencilOp(z0,N0,b0),q0=z0,D0=N0,W0=b0},setLocked:function(z0){_=z0},setClear:function(z0){if(f0!==z0)J.clearStencil(z0),f0=z0},reset:function(){_=!1,u=null,a=null,$0=null,G0=null,q0=null,D0=null,W0=null,f0=null}}}let K=new $,H=new Z,Y=new W,X={},U=new WeakMap,E={},q={},N={},M=new WeakMap,k=[],B=null,F=!1,D=null,z=null,w=null,I=null,P=null,A=null,G=null,L=new c0(0,0,0),T=0,g=!1,j=null,l=null,h=null,f=null,s=null,t=J.getParameter(J.MAX_COMBINED_TEXTURE_IMAGE_UNITS),b=!1,J0=0,c=J.getParameter(J.VERSION);if(c.indexOf("WebGL")!==-1)J0=parseFloat(/^WebGL (\d)/.exec(c)[1]),b=J0>=1;else if(c.indexOf("OpenGL ES")!==-1)J0=parseFloat(/^OpenGL ES (\d)/.exec(c)[1]),b=J0>=2;let r=null,V0={},O0=J.getParameter(J.SCISSOR_BOX),o=J.getParameter(J.VIEWPORT),Q0=new ZJ().fromArray(O0),k0=new ZJ().fromArray(o);function _0(_,u,a,$0){let G0=new Uint8Array(4),q0=J.createTexture();J.bindTexture(_,q0),J.texParameteri(_,J.TEXTURE_MIN_FILTER,J.NEAREST),J.texParameteri(_,J.TEXTURE_MAG_FILTER,J.NEAREST);for(let D0=0;D0<a;D0++)if(_===J.TEXTURE_3D||_===J.TEXTURE_2D_ARRAY)J.texImage3D(u,0,J.RGBA,1,1,$0,0,J.RGBA,J.UNSIGNED_BYTE,G0);else J.texImage2D(u+D0,0,J.RGBA,1,1,0,J.RGBA,J.UNSIGNED_BYTE,G0);return q0}let P0={};P0[J.TEXTURE_2D]=_0(J.TEXTURE_2D,J.TEXTURE_2D,1),P0[J.TEXTURE_CUBE_MAP]=_0(J.TEXTURE_CUBE_MAP,J.TEXTURE_CUBE_MAP_POSITIVE_X,6),P0[J.TEXTURE_2D_ARRAY]=_0(J.TEXTURE_2D_ARRAY,J.TEXTURE_2D_ARRAY,1,1),P0[J.TEXTURE_3D]=_0(J.TEXTURE_3D,J.TEXTURE_3D,1,1),K.setClear(0,0,0,1),H.setClear(1),Y.setClear(0),L0(J.DEPTH_TEST),H.setFunc(O6),YJ(!1),RJ(E6),L0(J.CULL_FACE),OJ(x9);function L0(_){if(E[_]!==!0)J.enable(_),E[_]=!0}function i0(_){if(E[_]!==!1)J.disable(_),E[_]=!1}function x0(_,u){if(_===J.FRAMEBUFFER){if(N[J.DRAW_FRAMEBUFFER]===u&&N[J.READ_FRAMEBUFFER]===u)return!1;return J.bindFramebuffer(J.FRAMEBUFFER,u),N[J.DRAW_FRAMEBUFFER]=u,N[J.READ_FRAMEBUFFER]=u,!0}if(N[_]===u)return!1;return J.bindFramebuffer(_,u),N[_]=u,!0}function v0(_){if(_===J.FRAMEBUFFER)_=J.DRAW_FRAMEBUFFER;return N[_]||null}function QJ(_,u){let a=k,$0=!1;if(_){if(a=M.get(u),a===void 0)a=[],M.set(u,a);let G0=_.textures;if(a.length!==G0.length||a[0]!==J.COLOR_ATTACHMENT0){for(let q0=0,D0=G0.length;q0<D0;q0++)a[q0]=J.COLOR_ATTACHMENT0+q0;a.length=G0.length,$0=!0}}else if(a[0]!==J.BACK)a[0]=J.BACK,$0=!0;if($0)J.drawBuffers(a)}function n0(_){if(B!==_)return J.useProgram(_),B=_,!0;return!1}let HJ={[F8]:J.FUNC_ADD,[S$]:J.FUNC_SUBTRACT,[j$]:J.FUNC_REVERSE_SUBTRACT};HJ[y$]=J.MIN,HJ[v$]=J.MAX;let XJ={[f$]:J.ZERO,[h$]:J.ONE,[b$]:J.SRC_COLOR,[g$]:J.SRC_ALPHA,[c$]:J.SRC_ALPHA_SATURATE,[d$]:J.DST_COLOR,[m$]:J.DST_ALPHA,[x$]:J.ONE_MINUS_SRC_COLOR,[p$]:J.ONE_MINUS_SRC_ALPHA,[u$]:J.ONE_MINUS_DST_COLOR,[l$]:J.ONE_MINUS_DST_ALPHA,[n$]:J.CONSTANT_COLOR,[s$]:J.ONE_MINUS_CONSTANT_COLOR,[i$]:J.CONSTANT_ALPHA,[o$]:J.ONE_MINUS_CONSTANT_ALPHA};function OJ(_,u,a,$0,G0,q0,D0,W0,f0,z0){if(_===x9){if(F===!0)i0(J.BLEND),F=!1;return}if(F===!1)L0(J.BLEND),F=!0;if(_!==T$){if(_!==D||z0!==g){if(z!==F8||P!==F8)J.blendEquation(J.FUNC_ADD),z=F8,P=F8;if(z0)switch(_){case w8:J.blendFuncSeparate(J.ONE,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case q6:J.blendFunc(J.ONE,J.ONE);break;case F6:J.blendFuncSeparate(J.ZERO,J.ONE_MINUS_SRC_COLOR,J.ZERO,J.ONE);break;case D6:J.blendFuncSeparate(J.DST_COLOR,J.ONE_MINUS_SRC_ALPHA,J.ZERO,J.ONE);break;default:w0("WebGLState: Invalid blending: ",_);break}else switch(_){case w8:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case q6:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE,J.ONE,J.ONE);break;case F6:w0("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case D6:w0("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:w0("WebGLState: Invalid blending: ",_);break}w=null,I=null,A=null,G=null,L.set(0,0,0),T=0,D=_,g=z0}return}if(G0=G0||u,q0=q0||a,D0=D0||$0,u!==z||G0!==P)J.blendEquationSeparate(HJ[u],HJ[G0]),z=u,P=G0;if(a!==w||$0!==I||q0!==A||D0!==G)J.blendFuncSeparate(XJ[a],XJ[$0],XJ[q0],XJ[D0]),w=a,I=$0,A=q0,G=D0;if(W0.equals(L)===!1||f0!==T)J.blendColor(W0.r,W0.g,W0.b,f0),L.copy(W0),T=f0;D=_,g=!1}function xJ(_,u){_.side===eJ?i0(J.CULL_FACE):L0(J.CULL_FACE);let a=_.side===PJ;if(u)a=!a;YJ(a),_.blending===w8&&_.transparent===!1?OJ(x9):OJ(_.blending,_.blendEquation,_.blendSrc,_.blendDst,_.blendEquationAlpha,_.blendSrcAlpha,_.blendDstAlpha,_.blendColor,_.blendAlpha,_.premultipliedAlpha),H.setFunc(_.depthFunc),H.setTest(_.depthTest),H.setMask(_.depthWrite),K.setMask(_.colorWrite);let $0=_.stencilWrite;if(Y.setTest($0),$0)Y.setMask(_.stencilWriteMask),Y.setFunc(_.stencilFunc,_.stencilRef,_.stencilFuncMask),Y.setOp(_.stencilFail,_.stencilZFail,_.stencilZPass);AJ(_.polygonOffset,_.polygonOffsetFactor,_.polygonOffsetUnits),_.alphaToCoverage===!0?L0(J.SAMPLE_ALPHA_TO_COVERAGE):i0(J.SAMPLE_ALPHA_TO_COVERAGE)}function YJ(_){if(j!==_){if(_)J.frontFace(J.CW);else J.frontFace(J.CCW);j=_}}function RJ(_){if(_!==P$){if(L0(J.CULL_FACE),_!==l)if(_===E6)J.cullFace(J.BACK);else if(_===w$)J.cullFace(J.FRONT);else J.cullFace(J.FRONT_AND_BACK)}else i0(J.CULL_FACE);l=_}function wJ(_){if(_!==h){if(b)J.lineWidth(_);h=_}}function AJ(_,u,a){if(_){if(L0(J.POLYGON_OFFSET_FILL),f!==u||s!==a){if(f=u,s=a,H.getReversed())u=-u,a=-a;J.polygonOffset(u,a)}}else i0(J.POLYGON_OFFSET_FILL)}function gJ(_){if(_)L0(J.SCISSOR_TEST);else i0(J.SCISSOR_TEST)}function S(_){if(_===void 0)_=J.TEXTURE0+t-1;if(r!==_)J.activeTexture(_),r=_}function pJ(_,u,a){if(a===void 0)if(r===null)a=J.TEXTURE0+t-1;else a=r;let $0=V0[a];if($0===void 0)$0={type:void 0,texture:void 0},V0[a]=$0;if($0.type!==_||$0.texture!==u){if(r!==a)J.activeTexture(a),r=a;J.bindTexture(_,u||P0[_]),$0.type=_,$0.texture=u}}function a0(){let _=V0[r];if(_!==void 0&&_.type!==void 0)J.bindTexture(_.type,null),_.type=void 0,_.texture=void 0}function FJ(){try{J.compressedTexImage2D(...arguments)}catch(_){w0("WebGLState:",_)}}function U0(){try{J.compressedTexImage3D(...arguments)}catch(_){w0("WebGLState:",_)}}function e0(){try{J.texSubImage2D(...arguments)}catch(_){w0("WebGLState:",_)}}function C0(){try{J.texSubImage3D(...arguments)}catch(_){w0("WebGLState:",_)}}function y0(){try{J.compressedTexSubImage2D(...arguments)}catch(_){w0("WebGLState:",_)}}function MJ(){try{J.compressedTexSubImage3D(...arguments)}catch(_){w0("WebGLState:",_)}}function V(){try{J.texStorage2D(...arguments)}catch(_){w0("WebGLState:",_)}}function O(){try{J.texStorage3D(...arguments)}catch(_){w0("WebGLState:",_)}}function y(){try{J.texImage2D(...arguments)}catch(_){w0("WebGLState:",_)}}function e(){try{J.texImage3D(...arguments)}catch(_){w0("WebGLState:",_)}}function i(_){if(q[_]!==void 0)return q[_];else return J.getParameter(_)}function Z0(_,u){if(q[_]!==u)J.pixelStorei(_,u),q[_]=u}function H0(_){if(Q0.equals(_)===!1)J.scissor(_.x,_.y,_.z,_.w),Q0.copy(_)}function d(_){if(k0.equals(_)===!1)J.viewport(_.x,_.y,_.z,_.w),k0.copy(_)}function n(_,u){let a=U.get(u);if(a===void 0)a=new WeakMap,U.set(u,a);let $0=a.get(_);if($0===void 0)$0=J.getUniformBlockIndex(u,_.name),J.uniformBlockBinding(u,$0,$0),a.set(_,$0)}function K0(_,u,a){let G0=U.get(u).get(_);if(X[G0]!==a)J.bindBufferBase(J.UNIFORM_BUFFER,G0,a),X[G0]=a}function I0(){J.disable(J.BLEND),J.disable(J.CULL_FACE),J.disable(J.DEPTH_TEST),J.disable(J.POLYGON_OFFSET_FILL),J.disable(J.SCISSOR_TEST),J.disable(J.STENCIL_TEST),J.disable(J.SAMPLE_ALPHA_TO_COVERAGE),J.blendEquation(J.FUNC_ADD),J.blendFunc(J.ONE,J.ZERO),J.blendFuncSeparate(J.ONE,J.ZERO,J.ONE,J.ZERO),J.blendColor(0,0,0,0),J.colorMask(!0,!0,!0,!0),J.clearColor(0,0,0,0),J.depthMask(!0),J.depthFunc(J.LESS),H.setReversed(!1),J.clearDepth(1),J.stencilMask(4294967295),J.stencilFunc(J.ALWAYS,0,4294967295),J.stencilOp(J.KEEP,J.KEEP,J.KEEP),J.clearStencil(0),J.cullFace(J.BACK),J.frontFace(J.CCW),J.polygonOffset(0,0),J.activeTexture(J.TEXTURE0),J.bindFramebuffer(J.FRAMEBUFFER,null),J.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),J.bindFramebuffer(J.READ_FRAMEBUFFER,null),J.useProgram(null),J.lineWidth(1),J.scissor(0,0,J.canvas.width,J.canvas.height),J.viewport(0,0,J.canvas.width,J.canvas.height),J.pixelStorei(J.PACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,!1),J.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),J.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,J.BROWSER_DEFAULT_WEBGL),J.pixelStorei(J.PACK_ROW_LENGTH,0),J.pixelStorei(J.PACK_SKIP_PIXELS,0),J.pixelStorei(J.PACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_ROW_LENGTH,0),J.pixelStorei(J.UNPACK_IMAGE_HEIGHT,0),J.pixelStorei(J.UNPACK_SKIP_PIXELS,0),J.pixelStorei(J.UNPACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_SKIP_IMAGES,0),E={},q={},r=null,V0={},N={},X={},M=new WeakMap,k=[],B=null,F=!1,D=null,z=null,w=null,I=null,P=null,A=null,G=null,L=new c0(0,0,0),T=0,g=!1,j=null,l=null,h=null,f=null,s=null,Q0.set(0,0,J.canvas.width,J.canvas.height),k0.set(0,0,J.canvas.width,J.canvas.height),K.reset(),H.reset(),Y.reset()}return{buffers:{color:K,depth:H,stencil:Y},enable:L0,disable:i0,bindFramebuffer:x0,getBoundFramebuffer:v0,drawBuffers:QJ,useProgram:n0,setBlending:OJ,setMaterial:xJ,setFlipSided:YJ,setCullFace:RJ,setLineWidth:wJ,setPolygonOffset:AJ,setScissorTest:gJ,activeTexture:S,bindTexture:pJ,unbindTexture:a0,compressedTexImage2D:FJ,compressedTexImage3D:U0,texImage2D:y,texImage3D:e,pixelStorei:Z0,getParameter:i,updateUBOMapping:n,uniformBlockBinding:K0,texStorage2D:V,texStorage3D:O,texSubImage2D:e0,texSubImage3D:C0,compressedTexSubImage2D:y0,compressedTexSubImage3D:MJ,scissor:H0,viewport:d,reset:I0}}function dU(J,Q,$,Z,W,K,H){let Y=Q.has("WEBGL_multisampled_render_to_texture")?Q.get("WEBGL_multisampled_render_to_texture"):null,X=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),U=new d0,E=new WeakMap,q=new Set,N,M=new WeakMap,k=new Set,B=new FinalizationRegistry((V)=>k.delete(V)),F=!1;try{F=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch(V){}function D(V,O){return F?new OffscreenCanvas(V,O):_8("canvas")}function z(V,O,y){let e=1,i=MJ(V);if(i.width>y||i.height>y)e=y/Math.max(i.width,i.height);if(e<1)if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&V instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&V instanceof ImageBitmap||typeof VideoFrame<"u"&&V instanceof VideoFrame){let Z0=Math.floor(e*i.width),H0=Math.floor(e*i.height);if(N===void 0)N=D(Z0,H0);let d=O?D(Z0,H0):N;return d.width=Z0,d.height=H0,d.getContext("2d").drawImage(V,0,0,Z0,H0),S0("WebGLRenderer: Texture has been resized from ("+i.width+"x"+i.height+") to ("+Z0+"x"+H0+")."),d}else{if("data"in V)S0("WebGLRenderer: Image in DataTexture is too big ("+i.width+"x"+i.height+").");return V}return V}function w(V){if(V.type===Q9&&(Q.has("OES_texture_float_linear")===!1||Q.has("EXT_color_buffer_float")===!1))return!1;return V.generateMipmaps}function I(V){J.generateMipmap(V)}function P(V){if(V.isWebGLCubeRenderTarget)return J.TEXTURE_CUBE_MAP;if(V.isWebGL3DRenderTarget)return J.TEXTURE_3D;if(V.isWebGLArrayRenderTarget||V.isCompressedArrayTexture)return J.TEXTURE_2D_ARRAY;return J.TEXTURE_2D}function A(V,O,y,e,i,Z0=!1){if(V!==null){if(J[V]!==void 0)return J[V];S0("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+V+"'")}let H0;if(e){if(H0=Q.get("EXT_texture_norm16"),!H0)S0("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension")}let d=O;if(O===J.RED){if(y===J.FLOAT)d=J.R32F;if(y===J.HALF_FLOAT)d=J.R16F;if(y===J.UNSIGNED_BYTE)d=J.R8;if(y===J.UNSIGNED_SHORT&&H0)d=H0.R16_EXT;if(y===J.SHORT&&H0)d=H0.R16_SNORM_EXT}if(O===J.RED_INTEGER){if(y===J.UNSIGNED_BYTE)d=J.R8UI;if(y===J.UNSIGNED_SHORT)d=J.R16UI;if(y===J.UNSIGNED_INT)d=J.R32UI;if(y===J.BYTE)d=J.R8I;if(y===J.SHORT)d=J.R16I;if(y===J.INT)d=J.R32I}if(O===J.RG){if(y===J.FLOAT)d=J.RG32F;if(y===J.HALF_FLOAT)d=J.RG16F;if(y===J.UNSIGNED_BYTE)d=J.RG8;if(y===J.UNSIGNED_SHORT&&H0)d=H0.RG16_EXT;if(y===J.SHORT&&H0)d=H0.RG16_SNORM_EXT}if(O===J.RG_INTEGER){if(y===J.UNSIGNED_BYTE)d=J.RG8UI;if(y===J.UNSIGNED_SHORT)d=J.RG16UI;if(y===J.UNSIGNED_INT)d=J.RG32UI;if(y===J.BYTE)d=J.RG8I;if(y===J.SHORT)d=J.RG16I;if(y===J.INT)d=J.RG32I}if(O===J.RGB_INTEGER){if(y===J.UNSIGNED_BYTE)d=J.RGB8UI;if(y===J.UNSIGNED_SHORT)d=J.RGB16UI;if(y===J.UNSIGNED_INT)d=J.RGB32UI;if(y===J.BYTE)d=J.RGB8I;if(y===J.SHORT)d=J.RGB16I;if(y===J.INT)d=J.RGB32I}if(O===J.RGBA_INTEGER){if(y===J.UNSIGNED_BYTE)d=J.RGBA8UI;if(y===J.UNSIGNED_SHORT)d=J.RGBA16UI;if(y===J.UNSIGNED_INT)d=J.RGBA32UI;if(y===J.BYTE)d=J.RGBA8I;if(y===J.SHORT)d=J.RGBA16I;if(y===J.INT)d=J.RGBA32I}if(O===J.RGB){if(y===J.UNSIGNED_SHORT&&H0)d=H0.RGB16_EXT;if(y===J.SHORT&&H0)d=H0.RGB16_SNORM_EXT;if(y===J.UNSIGNED_INT_5_9_9_9_REV)d=J.RGB9_E5;if(y===J.UNSIGNED_INT_10F_11F_11F_REV)d=J.R11F_G11F_B10F}if(O===J.RGBA){let n=Z0?UQ:m0.getTransfer(i);if(y===J.FLOAT)d=J.RGBA32F;if(y===J.HALF_FLOAT)d=J.RGBA16F;if(y===J.UNSIGNED_BYTE)d=n===t0?J.SRGB8_ALPHA8:J.RGBA8;if(y===J.UNSIGNED_SHORT&&H0)d=H0.RGBA16_EXT;if(y===J.SHORT&&H0)d=H0.RGBA16_SNORM_EXT;if(y===J.UNSIGNED_SHORT_4_4_4_4)d=J.RGBA4;if(y===J.UNSIGNED_SHORT_5_5_5_1)d=J.RGB5_A1}if(d===J.R16F||d===J.R32F||d===J.RG16F||d===J.RG32F||d===J.RGBA16F||d===J.RGBA32F)Q.get("EXT_color_buffer_float");return d}function G(V,O){let y;if(V){if(O===null||O===P9||O===p9)y=J.DEPTH24_STENCIL8;else if(O===Q9)y=J.DEPTH32F_STENCIL8;else if(O===S8)y=J.DEPTH24_STENCIL8,S0("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")}else if(O===null||O===P9||O===p9)y=J.DEPTH_COMPONENT24;else if(O===Q9)y=J.DEPTH_COMPONENT32F;else if(O===S8)y=J.DEPTH_COMPONENT16;return y}function L(V,O){if(w(V)===!0||V.isFramebufferTexture&&V.minFilter!==SJ&&V.minFilter!==fJ)return Math.log2(Math.max(O.width,O.height))+1;else if(V.mipmaps.length>0)return V.mipmaps.length;else if(V.isCompressedTexture&&Array.isArray(V.image))return O.mipmaps.length;else return 1}function T(V){let O=new WeakRef(V);Z.get(V).__ref=O,k.add(O),B.register(V,O,O)}function g(V){let O=Z.get(V).__ref;if(O===void 0)return;k.delete(O),B.unregister(O)}function j(V){h(V.target)}function l(V){f(V.target)}function h(V){if(V.removeEventListener("dispose",j),g(V),t(V),V.isVideoTexture)E.delete(V);if(V.isHTMLTexture)q.delete(V)}function f(V){V.removeEventListener("dispose",l),g(V),J0(V)}function s(){for(let V of k){let O=V.deref();if(O===void 0)continue;if(O.isRenderTarget===!0)f(O);else h(O)}k.clear(),q.clear()}function t(V){let O=Z.get(V);if(O.__webglInit===void 0)return;let y=V.source,e=M.get(y);if(e){let i=e[O.__cacheKey];if(i.usedTimes--,i.usedTimes===0)b(V);if(Object.keys(e).length===0)M.delete(y)}Z.remove(V)}function b(V){let O=Z.get(V);J.deleteTexture(O.__webglTexture);let y=V.source,e=M.get(y);delete e[O.__cacheKey],H.memory.textures--}function J0(V){let O=Z.get(V);if(O.__depthDisposeCallback)O.__depthDisposeCallback();let y=V.depthTexture;if(y&&y.renderTarget===V)h(y);if(V.isWebGLCubeRenderTarget)for(let i=0;i<6;i++){if(Array.isArray(O.__webglFramebuffer[i]))for(let Z0=0;Z0<O.__webglFramebuffer[i].length;Z0++)J.deleteFramebuffer(O.__webglFramebuffer[i][Z0]);else J.deleteFramebuffer(O.__webglFramebuffer[i]);if(O.__webglDepthbuffer)J.deleteRenderbuffer(O.__webglDepthbuffer[i])}else{if(Array.isArray(O.__webglFramebuffer))for(let i=0;i<O.__webglFramebuffer.length;i++)J.deleteFramebuffer(O.__webglFramebuffer[i]);else J.deleteFramebuffer(O.__webglFramebuffer);if(O.__webglDepthbuffer)J.deleteRenderbuffer(O.__webglDepthbuffer);if(O.__webglMultisampledFramebuffer)J.deleteFramebuffer(O.__webglMultisampledFramebuffer);if(O.__webglColorRenderbuffer){for(let i=0;i<O.__webglColorRenderbuffer.length;i++)if(O.__webglColorRenderbuffer[i])J.deleteRenderbuffer(O.__webglColorRenderbuffer[i])}if(O.__webglDepthRenderbuffer)J.deleteRenderbuffer(O.__webglDepthRenderbuffer)}let e=V.textures;for(let i=0,Z0=e.length;i<Z0;i++){let H0=Z.get(e[i]);if(H0.__webglTexture)J.deleteTexture(H0.__webglTexture),H.memory.textures--;Z.remove(e[i])}Z.remove(V)}let c=0;function r(){c=0}function V0(){return c}function O0(V){c=V}function o(){let V=c;if(V>=W.maxTextures)S0("WebGLTextures: Trying to use "+(V+1)+" texture units while this GPU supports only "+W.maxTextures);return c+=1,V}function Q0(V){let O=[];return O.push(V.wrapS),O.push(V.wrapT),O.push(V.wrapR||0),O.push(V.magFilter),O.push(V.minFilter),O.push(V.anisotropy),O.push(V.internalFormat),O.push(V.format),O.push(V.type),O.push(V.generateMipmaps),O.push(V.mipmapsAutoUpdate),O.push(V.premultiplyAlpha),O.push(V.flipY),O.push(V.unpackAlignment),O.push(V.colorSpace),O.join()}function k0(V,O){let y=Z.get(V);if(V.isVideoTexture)C0(V);if(V.isRenderTargetTexture===!1&&V.isExternalTexture!==!0&&V.version>0&&y.__version!==V.version){let e=V.image;if(e===null)S0("WebGLRenderer: Texture marked for update but no image data found.");else if(e.complete===!1)S0("WebGLRenderer: Texture marked for update but image is incomplete");else{OJ(y,V,O);return}}else if(V.isExternalTexture)y.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D,y.__webglTexture,J.TEXTURE0+O)}function _0(V,O){let y=Z.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&y.__version!==V.version){OJ(y,V,O);return}else if(V.isExternalTexture)y.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D_ARRAY,y.__webglTexture,J.TEXTURE0+O)}function P0(V,O){let y=Z.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&y.__version!==V.version){OJ(y,V,O);return}$.bindTexture(J.TEXTURE_3D,y.__webglTexture,J.TEXTURE0+O)}function L0(V,O){let y=Z.get(V);if(V.version>0&&y.__version!==V.version){xJ(y,V,O);return}$.bindTexture(J.TEXTURE_CUBE_MAP,y.__webglTexture,J.TEXTURE0+O)}let i0={[HZ]:J.REPEAT,[F7]:J.CLAMP_TO_EDGE,[YZ]:J.MIRRORED_REPEAT},x0={[SJ]:J.NEAREST,[D7]:J.NEAREST_MIPMAP_NEAREST,[I6]:J.NEAREST_MIPMAP_LINEAR,[fJ]:J.LINEAR,[XZ]:J.LINEAR_MIPMAP_NEAREST,[D8]:J.LINEAR_MIPMAP_LINEAR},v0={[MZ]:J.NEVER,[EQ]:J.ALWAYS,[kZ]:J.LESS,[GQ]:J.LEQUAL,[LZ]:J.EQUAL,[NQ]:J.GEQUAL,[VZ]:J.GREATER,[BZ]:J.NOTEQUAL};function QJ(V,O){let{magFilter:y,minFilter:e}=O;if(O.type===Q9&&O.format!==m9&&O.format!==R9&&Q.has("OES_texture_float_linear")===!1){if(y!==SJ||e!==SJ&&e!==D7)tJ("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.");y=SJ,e=e!==SJ&&e!==fJ&&O.mipmaps.length>0?D7:SJ}if(J.texParameteri(V,J.TEXTURE_WRAP_S,i0[O.wrapS]),J.texParameteri(V,J.TEXTURE_WRAP_T,i0[O.wrapT]),V===J.TEXTURE_3D||V===J.TEXTURE_2D_ARRAY)J.texParameteri(V,J.TEXTURE_WRAP_R,i0[O.wrapR]);if(J.texParameteri(V,J.TEXTURE_MAG_FILTER,x0[y]),J.texParameteri(V,J.TEXTURE_MIN_FILTER,x0[e]),O.compareFunction)J.texParameteri(V,J.TEXTURE_COMPARE_MODE,J.COMPARE_REF_TO_TEXTURE),J.texParameteri(V,J.TEXTURE_COMPARE_FUNC,v0[O.compareFunction]);if(Q.has("EXT_texture_filter_anisotropic")===!0){if(O.magFilter===SJ)return;if(O.minFilter!==I6&&O.minFilter!==D8)return;if(O.type===Q9&&Q.has("OES_texture_float_linear")===!1)return;if(O.anisotropy>1||Z.get(O).__currentAnisotropy){let i=Q.get("EXT_texture_filter_anisotropic");J.texParameterf(V,i.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(O.anisotropy,W.getMaxAnisotropy())),Z.get(O).__currentAnisotropy=O.anisotropy}}}function n0(V,O){let y=!1;if(V.__webglInit===void 0)V.__webglInit=!0,O.addEventListener("dispose",j),T(O);let e=O.source,i=M.get(e);if(i===void 0)i={},M.set(e,i);let Z0=Q0(O);if(Z0!==V.__cacheKey){if(i[Z0]===void 0)i[Z0]={texture:J.createTexture(),usedTimes:0},H.memory.textures++,y=!0;i[Z0].usedTimes++;let H0=i[V.__cacheKey];if(H0!==void 0){if(i[V.__cacheKey].usedTimes--,H0.usedTimes===0)b(O)}V.__cacheKey=Z0,V.__webglTexture=i[Z0].texture}return y}function HJ(V,O,y){return Math.floor(Math.floor(V/y)/O)}function XJ(V,O,y,e){let Z0=V.updateRanges;if(Z0.length===0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,O.width,O.height,y,e,O.data);else{Z0.sort((I0,_)=>I0.start-_.start);let H0=0;for(let I0=1;I0<Z0.length;I0++){let _=Z0[H0],u=Z0[I0],a=_.start+_.count,$0=HJ(u.start,O.width,4),G0=HJ(_.start,O.width,4);if(u.start<=a+1&&$0===G0&&HJ(u.start+u.count-1,O.width,4)===$0)_.count=Math.max(_.count,u.start+u.count-_.start);else++H0,Z0[H0]=u}Z0.length=H0+1;let d=$.getParameter(J.UNPACK_ROW_LENGTH),n=$.getParameter(J.UNPACK_SKIP_PIXELS),K0=$.getParameter(J.UNPACK_SKIP_ROWS);$.pixelStorei(J.UNPACK_ROW_LENGTH,O.width);for(let I0=0,_=Z0.length;I0<_;I0++){let u=Z0[I0],a=Math.floor(u.start/4),$0=Math.ceil(u.count/4),G0=a%O.width,q0=Math.floor(a/O.width),D0=$0,W0=1;$.pixelStorei(J.UNPACK_SKIP_PIXELS,G0),$.pixelStorei(J.UNPACK_SKIP_ROWS,q0),$.texSubImage2D(J.TEXTURE_2D,0,G0,q0,D0,1,y,e,O.data)}V.clearUpdateRanges(),$.pixelStorei(J.UNPACK_ROW_LENGTH,d),$.pixelStorei(J.UNPACK_SKIP_PIXELS,n),$.pixelStorei(J.UNPACK_SKIP_ROWS,K0)}}function OJ(V,O,y){let e=J.TEXTURE_2D;if(O.isDataArrayTexture||O.isCompressedArrayTexture)e=J.TEXTURE_2D_ARRAY;if(O.isData3DTexture)e=J.TEXTURE_3D;let i=n0(V,O),Z0=O.source;$.bindTexture(e,V.__webglTexture,J.TEXTURE0+y);let H0=Z.get(Z0);if(Z0.version!==H0.__version||i===!0){if($.activeTexture(J.TEXTURE0+y),(typeof ImageBitmap<"u"&&O.image instanceof ImageBitmap)===!1){let W0=m0.getPrimaries(m0.workingColorSpace),f0=O.colorSpace===d9?null:m0.getPrimaries(O.colorSpace),z0=O.colorSpace===d9||W0===f0?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,O.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,z0)}$.pixelStorei(J.UNPACK_ALIGNMENT,O.unpackAlignment);let n=z(O.image,!1,W.maxTextureSize);n=y0(O,n);let K0=K.convert(O.format,O.colorSpace),I0=K.convert(O.type),_=A(O.internalFormat,K0,I0,O.normalized,O.colorSpace,O.isVideoTexture);QJ(e,O);let u,a=O.mipmaps,$0=O.isVideoTexture!==!0,G0=H0.__version===void 0||i===!0,q0=Z0.dataReady,D0=L(O,n);if(O.isDepthTexture){if(_=G(O.format===R9,O.type),G0)if($0)$.texStorage2D(J.TEXTURE_2D,1,_,n.width,n.height);else $.texImage2D(J.TEXTURE_2D,0,_,n.width,n.height,0,K0,I0,null)}else if(O.isDataTexture)if(a.length>0){if($0&&G0)$.texStorage2D(J.TEXTURE_2D,D0,_,a[0].width,a[0].height);for(let W0=0,f0=a.length;W0<f0;W0++)if(u=a[W0],$0){if(q0)$.texSubImage2D(J.TEXTURE_2D,W0,0,0,u.width,u.height,K0,I0,u.data)}else $.texImage2D(J.TEXTURE_2D,W0,_,u.width,u.height,0,K0,I0,u.data);O.generateMipmaps=!1}else if($0){if(G0)$.texStorage2D(J.TEXTURE_2D,D0,_,n.width,n.height);if(q0)XJ(O,n,K0,I0)}else $.texImage2D(J.TEXTURE_2D,0,_,n.width,n.height,0,K0,I0,n.data);else if(O.isCompressedTexture)if(O.isCompressedArrayTexture){if($0&&G0)$.texStorage3D(J.TEXTURE_2D_ARRAY,D0,_,a[0].width,a[0].height,n.depth);for(let W0=0,f0=a.length;W0<f0;W0++)if(u=a[W0],O.format!==O9)if(K0!==null)if($0){if(q0)if(O.layerUpdates.size>0){let z0=mQ(u.width,u.height,O.format,O.type);for(let N0 of O.layerUpdates){let b0=u.data.subarray(N0*z0/u.data.BYTES_PER_ELEMENT,(N0+1)*z0/u.data.BYTES_PER_ELEMENT);$.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,W0,0,0,N0,u.width,u.height,1,K0,b0)}}else $.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,W0,0,0,0,u.width,u.height,n.depth,K0,u.data)}else $.compressedTexImage3D(J.TEXTURE_2D_ARRAY,W0,_,u.width,u.height,n.depth,0,u.data,0,0);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if($0){if(q0)$.texSubImage3D(J.TEXTURE_2D_ARRAY,W0,0,0,0,u.width,u.height,n.depth,K0,I0,u.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,W0,_,u.width,u.height,n.depth,0,K0,I0,u.data);if(O.layerUpdates.size>0)O.clearLayerUpdates()}else{if($0&&G0)$.texStorage2D(J.TEXTURE_2D,D0,_,a[0].width,a[0].height);for(let W0=0,f0=a.length;W0<f0;W0++)if(u=a[W0],O.format!==O9)if(K0!==null)if($0){if(q0)$.compressedTexSubImage2D(J.TEXTURE_2D,W0,0,0,u.width,u.height,K0,u.data)}else $.compressedTexImage2D(J.TEXTURE_2D,W0,_,u.width,u.height,0,u.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if($0){if(q0)$.texSubImage2D(J.TEXTURE_2D,W0,0,0,u.width,u.height,K0,I0,u.data)}else $.texImage2D(J.TEXTURE_2D,W0,_,u.width,u.height,0,K0,I0,u.data)}else if(O.isDataArrayTexture)if($0){if(G0)$.texStorage3D(J.TEXTURE_2D_ARRAY,D0,_,n.width,n.height,n.depth);if(q0)if(O.layerUpdates.size>0){let W0=mQ(n.width,n.height,O.format,O.type);for(let f0 of O.layerUpdates){let z0=n.data.subarray(f0*W0/n.data.BYTES_PER_ELEMENT,(f0+1)*W0/n.data.BYTES_PER_ELEMENT);$.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,f0,n.width,n.height,1,K0,I0,z0)}O.clearLayerUpdates()}else $.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,0,n.width,n.height,n.depth,K0,I0,n.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,0,_,n.width,n.height,n.depth,0,K0,I0,n.data);else if(O.isData3DTexture)if($0){if(G0)$.texStorage3D(J.TEXTURE_3D,D0,_,n.width,n.height,n.depth);if(q0)$.texSubImage3D(J.TEXTURE_3D,0,0,0,0,n.width,n.height,n.depth,K0,I0,n.data)}else $.texImage3D(J.TEXTURE_3D,0,_,n.width,n.height,n.depth,0,K0,I0,n.data);else if(O.isFramebufferTexture){if(G0)if($0)$.texStorage2D(J.TEXTURE_2D,D0,_,n.width,n.height);else{let{width:W0,height:f0}=n;for(let z0=0;z0<D0;z0++)$.texImage2D(J.TEXTURE_2D,z0,_,W0,f0,0,K0,I0,null),W0>>=1,f0>>=1}}else if(O.isHTMLTexture){if(typeof J.texElementSubImage2D==="function"){let W0=J.canvas;if(W0.getAttribute("content")!=="drawable")W0.setAttribute("content","drawable");if(!n.hasAttribute("drawable"))n.setAttribute("drawable","");if(n.parentNode!==W0){W0.appendChild(n),q.add(O),W0.onpaint=(b0)=>{let UJ=b0.changedElements;for(let jJ of q)if(UJ.includes(jJ.image))jJ.needsUpdate=!0},W0.requestPaint();return}let f0;try{f0=W0.getElementImageDefaultSize(n)}catch(b0){if(b0.name!=="InvalidStateError")throw b0;W0.requestPaint();return}let z0=Math.ceil(f0.width),N0=Math.ceil(f0.height);if(z0===0||N0===0)return;if(G0||V.__width!==z0||V.__height!==N0)$.texImage2D(J.TEXTURE_2D,0,J.RGBA8,z0,N0,0,J.RGBA,J.UNSIGNED_BYTE,null),V.__width=z0,V.__height=N0;J.texElementSubImage2D(J.TEXTURE_2D,0,0,0,n,{width:z0,height:N0}),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_MIN_FILTER,J.LINEAR),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_S,J.CLAMP_TO_EDGE),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_T,J.CLAMP_TO_EDGE)}}else if(a.length>0){if($0&&G0){let W0=MJ(a[0]);$.texStorage2D(J.TEXTURE_2D,D0,_,W0.width,W0.height)}for(let W0=0,f0=a.length;W0<f0;W0++)if(u=a[W0],$0){if(q0)$.texSubImage2D(J.TEXTURE_2D,W0,0,0,K0,I0,u)}else $.texImage2D(J.TEXTURE_2D,W0,_,K0,I0,u);O.generateMipmaps=!1}else if($0){if(G0){let W0=MJ(n);$.texStorage2D(J.TEXTURE_2D,D0,_,W0.width,W0.height)}if(q0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,K0,I0,n)}else $.texImage2D(J.TEXTURE_2D,0,_,K0,I0,n);if(w(O)&&O.mipmapsAutoUpdate===!0)I(e);if(H0.__version=Z0.version,O.onUpdate)O.onUpdate(O)}V.__version=O.version}function xJ(V,O,y){if(O.image.length!==6)return;let e=n0(V,O),i=O.source;$.bindTexture(J.TEXTURE_CUBE_MAP,V.__webglTexture,J.TEXTURE0+y);let Z0=Z.get(i);if(i.version!==Z0.__version||e===!0){$.activeTexture(J.TEXTURE0+y);let H0=m0.getPrimaries(m0.workingColorSpace),d=O.colorSpace===d9?null:m0.getPrimaries(O.colorSpace),n=O.colorSpace===d9||H0===d?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,O.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),$.pixelStorei(J.UNPACK_ALIGNMENT,O.unpackAlignment),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,n);let K0=O.isCompressedTexture||O.image[0].isCompressedTexture,I0=O.image[0]&&O.image[0].isDataTexture,_=[];for(let N0=0;N0<6;N0++){if(!K0&&!I0)_[N0]=z(O.image[N0],!0,W.maxCubemapSize);else _[N0]=I0?O.image[N0].image:O.image[N0];_[N0]=y0(O,_[N0])}let u=_[0],a=K.convert(O.format,O.colorSpace),$0=K.convert(O.type),G0=A(O.internalFormat,a,$0,O.normalized,O.colorSpace),q0=O.isVideoTexture!==!0,D0=Z0.__version===void 0||e===!0,W0=i.dataReady,f0=L(O,u);QJ(J.TEXTURE_CUBE_MAP,O);let z0;if(O.isDepthTexture){if(G0=G(O.format===R9,O.type),D0)if(q0)$.texStorage2D(J.TEXTURE_CUBE_MAP,1,G0,u.width,u.height);else for(let N0=0;N0<6;N0++)$.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,0,G0,u.width,u.height,0,a,$0,null)}else if(K0){if(q0&&D0)$.texStorage2D(J.TEXTURE_CUBE_MAP,f0,G0,u.width,u.height);for(let N0=0;N0<6;N0++){z0=_[N0].mipmaps;for(let b0=0;b0<z0.length;b0++){let UJ=z0[b0];if(O.format!==O9)if(a!==null)if(q0){if(W0)$.compressedTexSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0,0,0,UJ.width,UJ.height,a,UJ.data)}else $.compressedTexImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0,G0,UJ.width,UJ.height,0,UJ.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()");else if(q0){if(W0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0,0,0,UJ.width,UJ.height,a,$0,UJ.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0,G0,UJ.width,UJ.height,0,a,$0,UJ.data)}}}else{if(z0=O.mipmaps,q0&&D0){if(z0.length>0)f0++;let N0=MJ(_[0]);$.texStorage2D(J.TEXTURE_CUBE_MAP,f0,G0,N0.width,N0.height)}for(let N0=0;N0<6;N0++)if(I0){if(q0){if(W0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,0,0,0,_[N0].width,_[N0].height,a,$0,_[N0].data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,0,G0,_[N0].width,_[N0].height,0,a,$0,_[N0].data);for(let b0=0;b0<z0.length;b0++){let jJ=z0[b0].image[N0].image;if(q0){if(W0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0+1,0,0,jJ.width,jJ.height,a,$0,jJ.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0+1,G0,jJ.width,jJ.height,0,a,$0,jJ.data)}}else{if(q0){if(W0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,0,0,0,a,$0,_[N0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,0,G0,a,$0,_[N0]);for(let b0=0;b0<z0.length;b0++){let UJ=z0[b0];if(q0){if(W0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0+1,0,0,a,$0,UJ.image[N0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+N0,b0+1,G0,a,$0,UJ.image[N0])}}}if(w(O)&&O.mipmapsAutoUpdate===!0)I(J.TEXTURE_CUBE_MAP);if(Z0.__version=i.version,O.onUpdate)O.onUpdate(O)}V.__version=O.version}function YJ(V,O,y,e,i,Z0){let H0=K.convert(y.format,y.colorSpace),d=K.convert(y.type),n=A(y.internalFormat,H0,d,y.normalized,y.colorSpace),K0=Z.get(O),I0=Z.get(y);if(I0.__renderTarget=O,!K0.__hasExternalTextures){let _=Math.max(1,O.width>>Z0),u=Math.max(1,O.height>>Z0);if(i===J.TEXTURE_3D||i===J.TEXTURE_2D_ARRAY)$.texImage3D(i,Z0,n,_,u,O.depth,0,H0,d,null);else $.texImage2D(i,Z0,n,_,u,0,H0,d,null)}if($.bindFramebuffer(J.FRAMEBUFFER,V),e0(O))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,e,i,I0.__webglTexture,0,U0(O));else if(i===J.TEXTURE_2D||i>=J.TEXTURE_CUBE_MAP_POSITIVE_X&&i<=J.TEXTURE_CUBE_MAP_NEGATIVE_Z)J.framebufferTexture2D(J.FRAMEBUFFER,e,i,I0.__webglTexture,Z0);$.bindFramebuffer(J.FRAMEBUFFER,null)}function RJ(V,O,y){if(J.bindRenderbuffer(J.RENDERBUFFER,V),O.depthBuffer){let e=O.depthTexture,i=e&&e.isDepthTexture?e.type:null,Z0=G(O.stencilBuffer,i),H0=O.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(e0(O))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,U0(O),Z0,O.width,O.height);else if(y)J.renderbufferStorageMultisample(J.RENDERBUFFER,U0(O),Z0,O.width,O.height);else J.renderbufferStorage(J.RENDERBUFFER,Z0,O.width,O.height);J.framebufferRenderbuffer(J.FRAMEBUFFER,H0,J.RENDERBUFFER,V)}else{let e=O.textures;for(let i=0;i<e.length;i++){let Z0=e[i],H0=K.convert(Z0.format,Z0.colorSpace),d=K.convert(Z0.type),n=A(Z0.internalFormat,H0,d,Z0.normalized,Z0.colorSpace);if(e0(O))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,U0(O),n,O.width,O.height);else if(y)J.renderbufferStorageMultisample(J.RENDERBUFFER,U0(O),n,O.width,O.height);else J.renderbufferStorage(J.RENDERBUFFER,n,O.width,O.height)}}J.bindRenderbuffer(J.RENDERBUFFER,null)}function wJ(V,O,y){let e=O.isWebGLCubeRenderTarget===!0;if($.bindFramebuffer(J.FRAMEBUFFER,V),!(O.depthTexture&&O.depthTexture.isDepthTexture))throw Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let i=Z.get(O.depthTexture);i.__renderTarget=O;let Z0=e?O.depthTexture.image[0]:O.depthTexture.image;if(!i.__webglTexture||Z0.width!==O.width||Z0.height!==O.height)Z0.width=O.width,Z0.height=O.height,O.depthTexture.needsUpdate=!0;if(e)L0(O.depthTexture,0);else k0(O.depthTexture,0);let H0=i.__webglTexture,d=U0(O),n=e?J.TEXTURE_CUBE_MAP_POSITIVE_X+y:J.TEXTURE_2D,K0=O.depthTexture.format===R9?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(O.depthTexture.format===m9)if(e0(O))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,K0,n,H0,0,d);else J.framebufferTexture2D(J.FRAMEBUFFER,K0,n,H0,0);else if(O.depthTexture.format===R9)if(e0(O))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,K0,n,H0,0,d);else J.framebufferTexture2D(J.FRAMEBUFFER,K0,n,H0,0);else throw Error("THREE.WebGLTextures: Unknown depthTexture format.")}function AJ(V){let O=Z.get(V),y=V.isWebGLCubeRenderTarget===!0;if(O.__boundDepthTexture!==V.depthTexture){let e=V.depthTexture;if(O.__depthDisposeCallback)O.__depthDisposeCallback();if(e){let i=()=>{delete O.__boundDepthTexture,delete O.__depthDisposeCallback,e.removeEventListener("dispose",i)};e.addEventListener("dispose",i),O.__depthDisposeCallback=i}O.__boundDepthTexture=e}if(V.depthTexture&&!O.__autoAllocateDepthBuffer)if(y)for(let e=0;e<6;e++)wJ(O.__webglFramebuffer[e],V,e);else if(V.texture.mipmaps.length>0)wJ(O.__webglFramebuffer[0],V,0);else wJ(O.__webglFramebuffer,V,0);else if(y){O.__webglDepthbuffer=[];for(let e=0;e<6;e++)if($.bindFramebuffer(J.FRAMEBUFFER,O.__webglFramebuffer[e]),O.__webglDepthbuffer[e]===void 0)O.__webglDepthbuffer[e]=J.createRenderbuffer(),RJ(O.__webglDepthbuffer[e],V,!1);else{let i=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,Z0=O.__webglDepthbuffer[e];J.bindRenderbuffer(J.RENDERBUFFER,Z0),J.framebufferRenderbuffer(J.FRAMEBUFFER,i,J.RENDERBUFFER,Z0)}}else{if(V.texture.mipmaps.length>0)$.bindFramebuffer(J.FRAMEBUFFER,O.__webglFramebuffer[0]);else $.bindFramebuffer(J.FRAMEBUFFER,O.__webglFramebuffer);if(O.__webglDepthbuffer===void 0)O.__webglDepthbuffer=J.createRenderbuffer(),RJ(O.__webglDepthbuffer,V,!1);else{let i=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,Z0=O.__webglDepthbuffer;J.bindRenderbuffer(J.RENDERBUFFER,Z0),J.framebufferRenderbuffer(J.FRAMEBUFFER,i,J.RENDERBUFFER,Z0)}}$.bindFramebuffer(J.FRAMEBUFFER,null)}function gJ(V,O,y){let e=Z.get(V);if(O!==void 0)YJ(e.__webglFramebuffer,V,V.texture,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,0);if(y!==void 0)AJ(V)}function S(V){let O=V.texture,y=Z.get(V),e=Z.get(O);V.addEventListener("dispose",l),T(V);let i=V.textures,Z0=V.isWebGLCubeRenderTarget===!0,H0=i.length>1;if(!H0){if(e.__webglTexture===void 0)e.__webglTexture=J.createTexture();e.__version=O.version,H.memory.textures++}if(Z0){y.__webglFramebuffer=[];for(let d=0;d<6;d++)if(O.mipmaps.length>0){y.__webglFramebuffer[d]=[];for(let n=0;n<O.mipmaps.length;n++)y.__webglFramebuffer[d][n]=J.createFramebuffer()}else y.__webglFramebuffer[d]=J.createFramebuffer()}else{if(O.mipmaps.length>0){y.__webglFramebuffer=[];for(let d=0;d<O.mipmaps.length;d++)y.__webglFramebuffer[d]=J.createFramebuffer()}else y.__webglFramebuffer=J.createFramebuffer();if(H0)for(let d=0,n=i.length;d<n;d++){let K0=Z.get(i[d]);if(K0.__webglTexture===void 0)K0.__webglTexture=J.createTexture(),H.memory.textures++}if(V.samples>0&&e0(V)===!1){y.__webglMultisampledFramebuffer=J.createFramebuffer(),y.__webglColorRenderbuffer=[],$.bindFramebuffer(J.FRAMEBUFFER,y.__webglMultisampledFramebuffer);for(let d=0;d<i.length;d++){let n=i[d];y.__webglColorRenderbuffer[d]=J.createRenderbuffer(),J.bindRenderbuffer(J.RENDERBUFFER,y.__webglColorRenderbuffer[d]);let K0=K.convert(n.format,n.colorSpace),I0=K.convert(n.type),_=A(n.internalFormat,K0,I0,n.normalized,n.colorSpace,V.isXRRenderTarget===!0),u=U0(V);J.renderbufferStorageMultisample(J.RENDERBUFFER,u,_,V.width,V.height),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+d,J.RENDERBUFFER,y.__webglColorRenderbuffer[d])}if(J.bindRenderbuffer(J.RENDERBUFFER,null),V.depthBuffer)y.__webglDepthRenderbuffer=J.createRenderbuffer(),RJ(y.__webglDepthRenderbuffer,V,!0);$.bindFramebuffer(J.FRAMEBUFFER,null)}}if(Z0){$.bindTexture(J.TEXTURE_CUBE_MAP,e.__webglTexture),QJ(J.TEXTURE_CUBE_MAP,O);for(let d=0;d<6;d++)if(O.mipmaps.length>0)for(let n=0;n<O.mipmaps.length;n++)YJ(y.__webglFramebuffer[d][n],V,O,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+d,n);else YJ(y.__webglFramebuffer[d],V,O,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+d,0);if(w(O))I(J.TEXTURE_CUBE_MAP);else if(O.mipmaps.length>0)J.texParameteri(J.TEXTURE_CUBE_MAP,J.TEXTURE_MAX_LEVEL,O.mipmaps.length-1);$.unbindTexture()}else if(H0){for(let d=0,n=i.length;d<n;d++){let K0=i[d],I0=Z.get(K0),_=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)_=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(_,I0.__webglTexture),QJ(_,K0),YJ(y.__webglFramebuffer,V,K0,J.COLOR_ATTACHMENT0+d,_,0),w(K0))I(_)}$.unbindTexture()}else{let d=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)d=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(d,e.__webglTexture),QJ(d,O),O.mipmaps.length>0)for(let n=0;n<O.mipmaps.length;n++)YJ(y.__webglFramebuffer[n],V,O,J.COLOR_ATTACHMENT0,d,n);else YJ(y.__webglFramebuffer,V,O,J.COLOR_ATTACHMENT0,d,0);if(w(O))I(d);else if(O.mipmaps.length>0)J.texParameteri(d,J.TEXTURE_MAX_LEVEL,O.mipmaps.length-1);$.unbindTexture()}if(V.depthBuffer)AJ(V)}function pJ(V){let O=V.textures;for(let y=0,e=O.length;y<e;y++){let i=O[y];if(w(i)&&i.mipmapsAutoUpdate===!0){let Z0=P(V),H0=Z.get(i).__webglTexture;$.bindTexture(Z0,H0),I(Z0),$.unbindTexture()}}}let a0=[];function FJ(V){if(V.samples>0){if(e0(V)===!1){let{textures:O,width:y,height:e}=V,i=J.COLOR_BUFFER_BIT,Z0=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,H0=Z.get(V),d=O.length>1;if(d)for(let K0=0;K0<O.length;K0++)$.bindFramebuffer(J.FRAMEBUFFER,H0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+K0,J.RENDERBUFFER,null),$.bindFramebuffer(J.FRAMEBUFFER,H0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+K0,J.TEXTURE_2D,null,0);if($.bindFramebuffer(J.READ_FRAMEBUFFER,H0.__webglMultisampledFramebuffer),V.texture.mipmaps.length>0)$.bindFramebuffer(J.DRAW_FRAMEBUFFER,H0.__webglFramebuffer[0]);else $.bindFramebuffer(J.DRAW_FRAMEBUFFER,H0.__webglFramebuffer);for(let K0=0;K0<O.length;K0++){if(V.resolveDepthBuffer){if(V.depthBuffer)i|=J.DEPTH_BUFFER_BIT;if(V.stencilBuffer&&V.resolveStencilBuffer)i|=J.STENCIL_BUFFER_BIT}if(d){J.framebufferRenderbuffer(J.READ_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.RENDERBUFFER,H0.__webglColorRenderbuffer[K0]);let I0=Z.get(O[K0]).__webglTexture;J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,I0,0)}if(J.blitFramebuffer(0,0,y,e,0,0,y,e,i,J.NEAREST),X===!0){if(a0.length=0,a0.push(J.COLOR_ATTACHMENT0+K0),V.depthBuffer&&V.storeMultisampledDepthBuffer===!1)a0.push(Z0);J.invalidateFramebuffer(J.READ_FRAMEBUFFER,a0)}}if($.bindFramebuffer(J.READ_FRAMEBUFFER,null),$.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),d)for(let K0=0;K0<O.length;K0++){$.bindFramebuffer(J.FRAMEBUFFER,H0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+K0,J.RENDERBUFFER,H0.__webglColorRenderbuffer[K0]);let I0=Z.get(O[K0]).__webglTexture;$.bindFramebuffer(J.FRAMEBUFFER,H0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+K0,J.TEXTURE_2D,I0,0)}$.bindFramebuffer(J.DRAW_FRAMEBUFFER,H0.__webglMultisampledFramebuffer)}else if(V.depthBuffer&&V.storeMultisampledDepthBuffer===!1&&X){let O=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;J.invalidateFramebuffer(J.DRAW_FRAMEBUFFER,[O])}}}function U0(V){return Math.min(W.maxSamples,V.samples)}function e0(V){let O=Z.get(V);return V.samples>0&&Q.has("WEBGL_multisampled_render_to_texture")===!0&&O.__useRenderToTexture!==!1}function C0(V){let O=H.render.frame;if(E.get(V)!==O)E.set(V,O),V.update()}function y0(V,O){let{colorSpace:y,format:e,type:i}=V;if(V.isCompressedTexture===!0||V.isVideoTexture===!0)return O;if(y!==XQ&&y!==d9)if(m0.getTransfer(y)===t0){if(e!==O9||i!==sJ)S0("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.")}else w0("WebGLTextures: Unsupported texture color space:",y);return O}function MJ(V){if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement)U.width=V.naturalWidth||V.width,U.height=V.naturalHeight||V.height;else if(typeof VideoFrame<"u"&&V instanceof VideoFrame)U.width=V.displayWidth,U.height=V.displayHeight;else U.width=V.width,U.height=V.height;return U}this.allocateTextureUnit=o,this.resetTextureUnits=r,this.getTextureUnits=V0,this.setTextureUnits=O0,this.setTexture2D=k0,this.setTexture2DArray=_0,this.setTexture3D=P0,this.setTextureCube=L0,this.rebindTextures=gJ,this.setupRenderTarget=S,this.updateRenderTargetMipmap=pJ,this.updateMultisampleRenderTarget=FJ,this.setupDepthRenderbuffer=AJ,this.setupFrameBufferTexture=YJ,this.useMultisampledRTT=e0,this.dispose=s}function uU(J,Q){function $(Z,W=d9){let K,H=m0.getTransfer(W);if(Z===sJ)return J.UNSIGNED_BYTE;if(Z===_6)return J.UNSIGNED_SHORT_4_4_4_4;if(Z===P6)return J.UNSIGNED_SHORT_5_5_5_1;if(Z===NZ)return J.UNSIGNED_INT_5_9_9_9_REV;if(Z===EZ)return J.UNSIGNED_INT_10F_11F_11F_REV;if(Z===UZ)return J.BYTE;if(Z===GZ)return J.SHORT;if(Z===S8)return J.UNSIGNED_SHORT;if(Z===A6)return J.INT;if(Z===P9)return J.UNSIGNED_INT;if(Z===Q9)return J.FLOAT;if(Z===$9)return J.HALF_FLOAT;if(Z===qZ)return J.ALPHA;if(Z===FZ)return J.RGB;if(Z===O9)return J.RGBA;if(Z===m9)return J.DEPTH_COMPONENT;if(Z===R9)return J.DEPTH_STENCIL;if(Z===DZ)return J.RED;if(Z===w6)return J.RED_INTEGER;if(Z===l9)return J.RG;if(Z===C6)return J.RG_INTEGER;if(Z===T6)return J.RGBA_INTEGER;if(Z===O7||Z===R7||Z===M7||Z===k7)if(H===t0)if(K=Q.get("WEBGL_compressed_texture_s3tc_srgb"),K!==null){if(Z===O7)return K.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(Z===R7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(Z===M7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(Z===k7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(K=Q.get("WEBGL_compressed_texture_s3tc"),K!==null){if(Z===O7)return K.COMPRESSED_RGB_S3TC_DXT1_EXT;if(Z===R7)return K.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(Z===M7)return K.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(Z===k7)return K.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(Z===S6||Z===j6||Z===y6||Z===v6)if(K=Q.get("WEBGL_compressed_texture_pvrtc"),K!==null){if(Z===S6)return K.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(Z===j6)return K.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(Z===y6)return K.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(Z===v6)return K.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(Z===f6||Z===h6||Z===b6||Z===x6||Z===g6||Z===L7||Z===p6)if(K=Q.get("WEBGL_compressed_texture_etc"),K!==null){if(Z===f6||Z===h6)return H===t0?K.COMPRESSED_SRGB8_ETC2:K.COMPRESSED_RGB8_ETC2;if(Z===b6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:K.COMPRESSED_RGBA8_ETC2_EAC;if(Z===x6)return K.COMPRESSED_R11_EAC;if(Z===g6)return K.COMPRESSED_SIGNED_R11_EAC;if(Z===L7)return K.COMPRESSED_RG11_EAC;if(Z===p6)return K.COMPRESSED_SIGNED_RG11_EAC}else return null;if(Z===m6||Z===l6||Z===d6||Z===u6||Z===c6||Z===n6||Z===s6||Z===i6||Z===o6||Z===a6||Z===r6||Z===t6||Z===e6||Z===JQ)if(K=Q.get("WEBGL_compressed_texture_astc"),K!==null){if(Z===m6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:K.COMPRESSED_RGBA_ASTC_4x4_KHR;if(Z===l6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:K.COMPRESSED_RGBA_ASTC_5x4_KHR;if(Z===d6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:K.COMPRESSED_RGBA_ASTC_5x5_KHR;if(Z===u6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:K.COMPRESSED_RGBA_ASTC_6x5_KHR;if(Z===c6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:K.COMPRESSED_RGBA_ASTC_6x6_KHR;if(Z===n6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:K.COMPRESSED_RGBA_ASTC_8x5_KHR;if(Z===s6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:K.COMPRESSED_RGBA_ASTC_8x6_KHR;if(Z===i6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:K.COMPRESSED_RGBA_ASTC_8x8_KHR;if(Z===o6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:K.COMPRESSED_RGBA_ASTC_10x5_KHR;if(Z===a6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:K.COMPRESSED_RGBA_ASTC_10x6_KHR;if(Z===r6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:K.COMPRESSED_RGBA_ASTC_10x8_KHR;if(Z===t6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:K.COMPRESSED_RGBA_ASTC_10x10_KHR;if(Z===e6)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:K.COMPRESSED_RGBA_ASTC_12x10_KHR;if(Z===JQ)return H===t0?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:K.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(Z===QQ||Z===$Q||Z===ZQ)if(K=Q.get("EXT_texture_compression_bptc"),K!==null){if(Z===QQ)return H===t0?K.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:K.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(Z===$Q)return K.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(Z===ZQ)return K.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(Z===WQ||Z===KQ||Z===V7||Z===HQ)if(K=Q.get("EXT_texture_compression_rgtc"),K!==null){if(Z===WQ)return K.COMPRESSED_RED_RGTC1_EXT;if(Z===KQ)return K.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(Z===V7)return K.COMPRESSED_RED_GREEN_RGTC2_EXT;if(Z===HQ)return K.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;if(Z===p9)return J.UNSIGNED_INT_24_8;return J[Z]!==void 0?J[Z]:null}return{convert:$}}var cU=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,nU=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class OW{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(J,Q){if(this.texture===null){let $=new T7(J.texture);if(J.depthNear!==Q.depthNear||J.depthFar!==Q.depthFar)this.depthNear=J.depthNear,this.depthFar=J.depthFar;this.texture=$}}getMesh(J){if(this.texture!==null){if(this.mesh===null){let Q=J.cameras[0].viewport,$=new K9({vertexShader:cU,fragmentShader:nU,uniforms:{depthColor:{value:this.texture},depthWidth:{value:Q.z},depthHeight:{value:Q.w}}});this.mesh=new W9(new M8(20,20),$)}}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class RW extends M9{constructor(J,Q){super();let $=this,Z=null,W=1,K=null,H="local-floor",Y=1,X=null,U=null,E=null,q=null,N=null,M=null,k=typeof XRWebGLBinding<"u",B=new OW,F={},D=Q.getContextAttributes(),z=null,w=null,I=[],P=[],A=new d0,G=null,L=null,T=new vJ;T.viewport=new ZJ;let g=new vJ;g.viewport=new ZJ;let j=[T,g],l=new xQ,h=null,f=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(o){let Q0=I[o];if(Q0===void 0)Q0=new v8,I[o]=Q0;return Q0.getTargetRaySpace()},this.getControllerGrip=function(o){let Q0=I[o];if(Q0===void 0)Q0=new v8,I[o]=Q0;return Q0.getGripSpace()},this.getHand=function(o){let Q0=I[o];if(Q0===void 0)Q0=new v8,I[o]=Q0;return Q0.getHandSpace()};function s(o){let Q0=P.indexOf(o.inputSource);if(Q0===-1)return;let k0=I[Q0];if(k0!==void 0)k0.update(o.inputSource,o.frame,X||K),k0.dispatchEvent({type:o.type,data:o.inputSource})}function t(){Z.removeEventListener("select",s),Z.removeEventListener("selectstart",s),Z.removeEventListener("selectend",s),Z.removeEventListener("squeeze",s),Z.removeEventListener("squeezestart",s),Z.removeEventListener("squeezeend",s),Z.removeEventListener("end",t),Z.removeEventListener("inputsourceschange",b);for(let o=0;o<I.length;o++){let Q0=P[o];if(Q0===null)continue;P[o]=null,I[o].disconnect(Q0)}h=null,f=null,B.reset();for(let o in F)delete F[o];if(J.setRenderTarget(z),N=null,q=null,E=null,Z=null,w=null,O0.stop(),$.isPresenting=!1,J.setPixelRatio(G),J.setSize(A.width,A.height,!1),L!==null){let o=L.camera;o.fov=L.fov,o.zoom=L.zoom,o.updateProjectionMatrix(),L=null}$.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(o){if(W=o,$.isPresenting===!0)S0("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(o){if(H=o,$.isPresenting===!0)S0("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return X||K},this.setReferenceSpace=function(o){X=o},this.getBaseLayer=function(){return q!==null?q:N},this.getBinding=function(){if(E===null&&k)E=new XRWebGLBinding(Z,Q);return E},this.getFrame=function(){return M},this.getSession=function(){return Z},this.setSession=async function(o){if(Z=o,Z!==null){if(z=J.getRenderTarget(),Z.addEventListener("select",s),Z.addEventListener("selectstart",s),Z.addEventListener("selectend",s),Z.addEventListener("squeeze",s),Z.addEventListener("squeezestart",s),Z.addEventListener("squeezeend",s),Z.addEventListener("end",t),Z.addEventListener("inputsourceschange",b),D.xrCompatible!==!0)await Q.makeXRCompatible();if(G=J.getPixelRatio(),J.getSize(A),!(k&&("createProjectionLayer"in XRWebGLBinding.prototype))){let k0={antialias:D.antialias,alpha:!0,depth:D.depth,stencil:D.stencil,framebufferScaleFactor:W};N=new XRWebGLLayer(Z,Q,k0),Z.updateRenderState({baseLayer:N}),J.setPixelRatio(1),J.setSize(N.framebufferWidth,N.framebufferHeight,!1),w=new hJ(N.framebufferWidth,N.framebufferHeight,{format:O9,type:sJ,colorSpace:J.outputColorSpace,stencilBuffer:D.stencil,resolveDepthBuffer:N.ignoreDepthValues===!1,resolveStencilBuffer:N.ignoreDepthValues===!1,storeMultisampledDepthBuffer:N.ignoreDepthValues===!1,storeMultisampledStencilBuffer:N.ignoreDepthValues===!1})}else{let k0=null,_0=null,P0=null;if(D.depth)P0=D.stencil?Q.DEPTH24_STENCIL8:Q.DEPTH_COMPONENT24,k0=D.stencil?R9:m9,_0=D.stencil?p9:P9;let L0={colorFormat:Q.RGBA8,depthFormat:P0,scaleFactor:W};E=this.getBinding(),q=E.createProjectionLayer(L0),Z.updateRenderState({layers:[q]}),J.setPixelRatio(1),J.setSize(q.textureWidth,q.textureHeight,!1),w=new hJ(q.textureWidth,q.textureHeight,{format:O9,type:sJ,depthTexture:new C9(q.textureWidth,q.textureHeight,_0,void 0,void 0,void 0,void 0,void 0,void 0,k0),stencilBuffer:D.stencil,colorSpace:J.outputColorSpace,samples:D.antialias?4:0,resolveDepthBuffer:q.ignoreDepthValues===!1,resolveStencilBuffer:q.ignoreDepthValues===!1,storeMultisampledDepthBuffer:q.ignoreDepthValues===!1,storeMultisampledStencilBuffer:q.ignoreDepthValues===!1})}w.isXRRenderTarget=!0,this.setFoveation(Y),X=null,K=await Z.requestReferenceSpace(H),O0.setContext(Z),O0.start(),$.isPresenting=!0,$.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(Z!==null)return Z.environmentBlendMode},this.getDepthTexture=function(){return B.getDepthTexture()};function b(o){for(let Q0=0;Q0<o.removed.length;Q0++){let k0=o.removed[Q0],_0=P.indexOf(k0);if(_0>=0)P[_0]=null,I[_0].disconnect(k0)}for(let Q0=0;Q0<o.added.length;Q0++){let k0=o.added[Q0],_0=P.indexOf(k0);if(_0===-1){for(let L0=0;L0<I.length;L0++)if(L0>=P.length){P.push(k0),_0=L0;break}else if(P[L0]===null){P[L0]=k0,_0=L0;break}if(_0===-1)break}let P0=I[_0];if(P0)P0.connect(k0)}}function J0(o,Q0){if(Q0===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(Q0.matrixWorld,o.matrix);o.matrixWorldInverse.copy(o.matrixWorld).invert()}this.updateCamera=function(o){if(Z===null)return;let{near:Q0,far:k0}=o;if(B.texture!==null){if(B.depthNear>0)Q0=B.depthNear;if(B.depthFar>0)k0=B.depthFar}if(l.near=g.near=T.near=Q0,l.far=g.far=T.far=k0,h!==l.near||f!==l.far)Z.updateRenderState({depthNear:l.near,depthFar:l.far}),h=l.near,f=l.far;l.layers.mask=o.layers.mask|6,T.layers.mask=l.layers.mask&-5,g.layers.mask=l.layers.mask&-3;let _0=o.parent,P0=l.cameras;J0(l,_0);for(let L0=0;L0<P0.length;L0++)J0(P0[L0],_0);if(l.projectionMatrix.copy(T.projectionMatrix),l.projectionMatrixInverse.copy(T.projectionMatrixInverse),L===null&&o.isPerspectiveCamera)L={camera:o,fov:o.fov,zoom:o.zoom};c(o,l,_0)};function c(o,Q0,k0){if(k0===null)o.matrix.copy(Q0.matrixWorld);else o.matrix.copy(k0.matrixWorld),o.matrix.invert(),o.matrix.multiply(Q0.matrixWorld);if(o.matrix.decompose(o.position,o.quaternion,o.scale),o.updateMatrixWorld(!0),o.projectionMatrix.copy(Q0.projectionMatrix),o.projectionMatrixInverse.copy(Q0.projectionMatrixInverse),o.isPerspectiveCamera)o.fov=q7*2*Math.atan(1/o.projectionMatrix.elements[5]),o.zoom=1}this.getCamera=function(){return l},this.getFoveation=function(){if(q===null&&N===null)return;return Y},this.setFoveation=function(o){if(Y=o,q!==null)q.fixedFoveation=o;if(N!==null&&N.fixedFoveation!==void 0)N.fixedFoveation=o},this.hasDepthSensing=function(){return B.texture!==null},this.getDepthSensingMesh=function(){return B.getMesh(l)},this.getCameraTexture=function(o){return F[o]};let r=null;function V0(o,Q0){if(U=Q0.getViewerPose(X||K),M=Q0,U!==null){let k0=U.views;if(N!==null)J.setRenderTargetFramebuffer(w,N.framebuffer),J.setRenderTarget(w);let _0=!1;if(k0.length!==l.cameras.length)l.cameras.length=0,_0=!0;for(let x0=0;x0<k0.length;x0++){let v0=k0[x0],QJ=null;if(N!==null)QJ=N.getViewport(v0);else{let HJ=E.getViewSubImage(q,v0);if(QJ=HJ.viewport,x0===0)J.setRenderTargetTextures(w,HJ.colorTexture,HJ.depthStencilTexture),J.setRenderTarget(w)}let n0=j[x0];if(n0===void 0)n0=new vJ,n0.layers.enable(x0),n0.viewport=new ZJ,j[x0]=n0;if(n0.matrix.fromArray(v0.transform.matrix),n0.matrix.decompose(n0.position,n0.quaternion,n0.scale),n0.projectionMatrix.fromArray(v0.projectionMatrix),n0.projectionMatrixInverse.copy(n0.projectionMatrix).invert(),n0.viewport.set(QJ.x,QJ.y,QJ.width,QJ.height),x0===0)l.matrix.copy(n0.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale);if(_0===!0)l.cameras.push(n0)}let P0=Z.enabledFeatures;if(P0&&P0.includes("depth-sensing")&&Z.depthUsage=="gpu-optimized"&&k){E=$.getBinding();let x0=E.getDepthInformation(k0[0]);if(x0&&x0.isValid&&x0.texture)B.init(x0,Z.renderState)}if(P0&&P0.includes("camera-access")&&k){J.state.unbindTexture(),E=$.getBinding();for(let x0=0;x0<k0.length;x0++){let v0=k0[x0].camera;if(v0){let QJ=F[v0];if(!QJ)QJ=new T7,F[v0]=QJ;let n0=E.getCameraImage(v0);QJ.sourceTexture=n0}}}}for(let k0=0;k0<I.length;k0++){let _0=P[k0],P0=I[k0];if(_0!==null&&P0!==void 0)P0.update(_0,Q0,X||K)}if(r)r(o,Q0);if(Q0.detectedPlanes)$.dispatchEvent({type:"planesdetected",data:Q0});M=null}let O0=new JW;O0.setAnimationLoop(V0),this.setAnimationLoop=function(o){r=o},this.dispose=function(){}}}var sU=new KJ,MW=new j0;MW.set(-1,0,0,0,1,0,0,0,1);function iU(J,Q){function $(F,D){if(F.matrixAutoUpdate===!0)F.updateMatrix();D.value.copy(F.matrix)}function Z(F,D){if(D.color.getRGB(F.fogColor.value,IQ(J)),D.isFog)F.fogNear.value=D.near,F.fogFar.value=D.far;else if(D.isFogExp2)F.fogDensity.value=D.density}function W(F,D,z,w,I){if(D.isNodeMaterial)D.uniformsNeedUpdate=!1;else if(D.isMeshBasicMaterial)K(F,D);else if(D.isMeshLambertMaterial){if(K(F,D),D.envMap)F.envMapIntensity.value=D.envMapIntensity}else if(D.isMeshToonMaterial)K(F,D),q(F,D);else if(D.isMeshPhongMaterial){if(K(F,D),E(F,D),D.envMap)F.envMapIntensity.value=D.envMapIntensity}else if(D.isMeshStandardMaterial){if(K(F,D),N(F,D),D.isMeshPhysicalMaterial)M(F,D,I)}else if(D.isMeshMatcapMaterial)K(F,D),k(F,D);else if(D.isMeshDepthMaterial)K(F,D);else if(D.isMeshDistanceMaterial)K(F,D),B(F,D);else if(D.isMeshNormalMaterial)K(F,D);else if(D.isLineBasicMaterial){if(H(F,D),D.isLineDashedMaterial)Y(F,D)}else if(D.isPointsMaterial)X(F,D,z,w);else if(D.isSpriteMaterial)U(F,D);else if(D.isShadowMaterial)F.color.value.copy(D.color),F.opacity.value=D.opacity;else if(D.isShaderMaterial)D.uniformsNeedUpdate=!1}function K(F,D){if(F.opacity.value=D.opacity,D.color)F.diffuse.value.copy(D.color);if(D.emissive)F.emissive.value.copy(D.emissive).multiplyScalar(D.emissiveIntensity);if(D.map)F.map.value=D.map,$(D.map,F.mapTransform);if(D.alphaMap)F.alphaMap.value=D.alphaMap,$(D.alphaMap,F.alphaMapTransform);if(D.bumpMap){if(F.bumpMap.value=D.bumpMap,$(D.bumpMap,F.bumpMapTransform),F.bumpScale.value=D.bumpScale,D.side===PJ)F.bumpScale.value*=-1}if(D.normalMap){if(F.normalMap.value=D.normalMap,$(D.normalMap,F.normalMapTransform),F.normalScale.value.copy(D.normalScale),D.side===PJ)F.normalScale.value.negate()}if(D.displacementMap)F.displacementMap.value=D.displacementMap,$(D.displacementMap,F.displacementMapTransform),F.displacementScale.value=D.displacementScale,F.displacementBias.value=D.displacementBias;if(D.emissiveMap)F.emissiveMap.value=D.emissiveMap,$(D.emissiveMap,F.emissiveMapTransform);if(D.specularMap)F.specularMap.value=D.specularMap,$(D.specularMap,F.specularMapTransform);if(D.alphaTest>0)F.alphaTest.value=D.alphaTest;let z=Q.get(D),w=z.envMap,I=z.envMapRotation;if(w){if(F.envMap.value=w,F.envMapRotation.value.setFromMatrix4(sU.makeRotationFromEuler(I)).transpose(),w.isCubeTexture&&w.isRenderTargetTexture===!1)F.envMapRotation.value.premultiply(MW);F.reflectivity.value=D.reflectivity,F.ior.value=D.ior,F.refractionRatio.value=D.refractionRatio}if(D.lightMap)F.lightMap.value=D.lightMap,F.lightMapIntensity.value=D.lightMapIntensity,$(D.lightMap,F.lightMapTransform);if(D.aoMap)F.aoMap.value=D.aoMap,F.aoMapIntensity.value=D.aoMapIntensity,$(D.aoMap,F.aoMapTransform)}function H(F,D){if(F.diffuse.value.copy(D.color),F.opacity.value=D.opacity,D.map)F.map.value=D.map,$(D.map,F.mapTransform)}function Y(F,D){F.dashSize.value=D.dashSize,F.totalSize.value=D.dashSize+D.gapSize,F.scale.value=D.scale}function X(F,D,z,w){if(F.diffuse.value.copy(D.color),F.opacity.value=D.opacity,F.size.value=D.size*z,F.scale.value=w*0.5,D.map)F.map.value=D.map,$(D.map,F.uvTransform);if(D.alphaMap)F.alphaMap.value=D.alphaMap,$(D.alphaMap,F.alphaMapTransform);if(D.alphaTest>0)F.alphaTest.value=D.alphaTest}function U(F,D){if(F.diffuse.value.copy(D.color),F.opacity.value=D.opacity,F.rotation.value=D.rotation,D.map)F.map.value=D.map,$(D.map,F.mapTransform);if(D.alphaMap)F.alphaMap.value=D.alphaMap,$(D.alphaMap,F.alphaMapTransform);if(D.alphaTest>0)F.alphaTest.value=D.alphaTest}function E(F,D){F.specular.value.copy(D.specular),F.shininess.value=Math.max(D.shininess,0.0001)}function q(F,D){if(D.gradientMap)F.gradientMap.value=D.gradientMap}function N(F,D){if(F.metalness.value=D.metalness,D.metalnessMap)F.metalnessMap.value=D.metalnessMap,$(D.metalnessMap,F.metalnessMapTransform);if(F.roughness.value=D.roughness,D.roughnessMap)F.roughnessMap.value=D.roughnessMap,$(D.roughnessMap,F.roughnessMapTransform);if(D.envMap)F.envMapIntensity.value=D.envMapIntensity}function M(F,D,z){if(F.ior.value=D.ior,D.diffuseRoughness>0){if(F.diffuseRoughness.value=D.diffuseRoughness,D.diffuseRoughnessMap)F.diffuseRoughnessMap.value=D.diffuseRoughnessMap,$(D.diffuseRoughnessMap,F.diffuseRoughnessMapTransform)}if(D.sheen>0){if(F.sheenColor.value.copy(D.sheenColor).multiplyScalar(D.sheen),F.sheenRoughness.value=D.sheenRoughness,D.sheenColorMap)F.sheenColorMap.value=D.sheenColorMap,$(D.sheenColorMap,F.sheenColorMapTransform);if(D.sheenRoughnessMap)F.sheenRoughnessMap.value=D.sheenRoughnessMap,$(D.sheenRoughnessMap,F.sheenRoughnessMapTransform)}if(D.clearcoat>0){if(F.clearcoat.value=D.clearcoat,F.clearcoatRoughness.value=D.clearcoatRoughness,D.clearcoatMap)F.clearcoatMap.value=D.clearcoatMap,$(D.clearcoatMap,F.clearcoatMapTransform);if(D.clearcoatRoughnessMap)F.clearcoatRoughnessMap.value=D.clearcoatRoughnessMap,$(D.clearcoatRoughnessMap,F.clearcoatRoughnessMapTransform);if(D.clearcoatNormalMap){if(F.clearcoatNormalMap.value=D.clearcoatNormalMap,$(D.clearcoatNormalMap,F.clearcoatNormalMapTransform),F.clearcoatNormalScale.value.copy(D.clearcoatNormalScale),D.side===PJ)F.clearcoatNormalScale.value.negate()}}if(D.dispersion>0)F.dispersion.value=D.dispersion;if(D.retroreflectivity>0)F.retroreflectivity.value=D.retroreflectivity;if(D.iridescence>0){if(F.iridescence.value=D.iridescence,F.iridescenceIOR.value=D.iridescenceIOR,F.iridescenceThicknessMinimum.value=D.iridescenceThicknessMinimum,F.iridescenceThicknessMaximum.value=D.iridescenceThicknessMaximum,D.iridescenceMap)F.iridescenceMap.value=D.iridescenceMap,$(D.iridescenceMap,F.iridescenceMapTransform);if(D.iridescenceThicknessMap)F.iridescenceThicknessMap.value=D.iridescenceThicknessMap,$(D.iridescenceThicknessMap,F.iridescenceThicknessMapTransform)}if(D.transmission>0){if(F.transmission.value=D.transmission,F.transmissionSamplerMap.value=z.texture,F.transmissionSamplerSize.value.set(z.width,z.height),D.transmissionMap)F.transmissionMap.value=D.transmissionMap,$(D.transmissionMap,F.transmissionMapTransform);if(F.thickness.value=D.thickness,D.thicknessMap)F.thicknessMap.value=D.thicknessMap,$(D.thicknessMap,F.thicknessMapTransform);F.attenuationDistance.value=D.attenuationDistance,F.attenuationColor.value.copy(D.attenuationColor)}if(D.anisotropy>0){if(F.anisotropyVector.value.set(D.anisotropy*Math.cos(D.anisotropyRotation),D.anisotropy*Math.sin(D.anisotropyRotation)),D.anisotropyMap)F.anisotropyMap.value=D.anisotropyMap,$(D.anisotropyMap,F.anisotropyMapTransform)}if(F.specularIntensity.value=D.specularIntensity,F.specularColor.value.copy(D.specularColor),D.specularColorMap)F.specularColorMap.value=D.specularColorMap,$(D.specularColorMap,F.specularColorMapTransform);if(D.specularIntensityMap)F.specularIntensityMap.value=D.specularIntensityMap,$(D.specularIntensityMap,F.specularIntensityMapTransform)}function k(F,D){if(D.matcap)F.matcap.value=D.matcap}function B(F,D){let z=Q.get(D).light;F.referencePosition.value.setFromMatrixPosition(z.matrixWorld),F.nearDistance.value=z.shadow.camera.near,F.farDistance.value=z.shadow.camera.far}return{refreshFogUniforms:Z,refreshMaterialUniforms:W}}function oU(J,Q,$,Z){let W={},K={};function H(z,w){let I=w.program;Z.uniformBlockBinding(z,I,W[z.id])}function Y(z,w){let I=W[z.id];if(I===void 0)k(z),I=X(z),W[z.id]=I,z.addEventListener("dispose",F);let P=w.program;Z.updateUBOMapping(z,P);let A=Q.render.frame;if(K[z.id]!==A)U(z),K[z.id]=A}function X(z){let w=J.createBuffer(),I=z.__size,P=z.usage;return J.bindBuffer(J.UNIFORM_BUFFER,w),J.bufferData(J.UNIFORM_BUFFER,I,P),J.bindBuffer(J.UNIFORM_BUFFER,null),w}function U(z){let w=W[z.id],I=z.uniforms,P=z.__cache;J.bindBuffer(J.UNIFORM_BUFFER,w);for(let A=0,G=I.length;A<G;A++){let L=I[A];if(Array.isArray(L))for(let T=0,g=L.length;T<g;T++)E(L[T],A,T,P);else E(L,A,0,P)}J.bindBuffer(J.UNIFORM_BUFFER,null)}function E(z,w,I,P){if(N(z,w,I,P)===!0){let{__offset:A,value:G}=z;if(Array.isArray(G)){let L=0;for(let T=0;T<G.length;T++){let g=G[T],j=B(g,!0);q(g,z.__data,L),L+=j.storage/Float32Array.BYTES_PER_ELEMENT}}else q(G,z.__data,0);J.bufferSubData(J.UNIFORM_BUFFER,A,z.__data)}}function q(z,w,I){if(typeof z==="number"||typeof z==="boolean")w[I]=z;else if(z.isMatrix3)w[I]=z.elements[0],w[I+1]=z.elements[1],w[I+2]=z.elements[2],w[I+3]=0,w[I+4]=z.elements[3],w[I+5]=z.elements[4],w[I+6]=z.elements[5],w[I+7]=0,w[I+8]=z.elements[6],w[I+9]=z.elements[7],w[I+10]=z.elements[8],w[I+11]=0;else if(ArrayBuffer.isView(z))w.set(z.subarray(0,w.length-I),I);else z.toArray(w,I)}function N(z,w,I,P){let A=z.value,G=w+"_"+I;if(Array.isArray(A)){if(P[G]===void 0)P[G]=[];let L=P[G],T=!1;for(let g=0;g<A.length;g++)if(M(A[g],L,g)===!0)T=!0;return T}return M(A,P,G)}function M(z,w,I){if(w[I]===void 0){if(typeof z==="number"||typeof z==="boolean")w[I]=z;else if(ArrayBuffer.isView(z))w[I]=z.slice();else w[I]=z.clone();return!0}else{let P=w[I];if(typeof z==="number"||typeof z==="boolean"){if(P!==z)return w[I]=z,!0}else if(ArrayBuffer.isView(z))return!0;else if(P.equals(z)===!1)return P.copy(z),!0}return!1}function k(z){let w=z.uniforms,I=0,P=16;for(let G=0,L=w.length;G<L;G++){let T=Array.isArray(w[G])?w[G]:[w[G]];for(let g=0,j=T.length;g<j;g++){let l=T[g],h=Array.isArray(l.value)?l.value:[l.value],f=Array.isArray(w[G])||Array.isArray(l.value),s=I;for(let b=0,J0=h.length;b<J0;b++){let c=h[b],r=B(c,f),V0=I%P,O0=V0%r.boundary,o=V0+O0;if(I+=O0,o!==0&&P-o<r.storage)I+=P-o;if(b===0)s=I;I+=r.storage}let t=l.type==="int"?Int32Array:l.type==="uint"?Uint32Array:Float32Array;l.__data=new t((I-s)/Float32Array.BYTES_PER_ELEMENT),l.__offset=s}}let A=I%P;if(A>0)I+=P-A;return z.__size=I,z.__cache={},this}function B(z,w){let I={boundary:0,storage:0};if(typeof z==="number"||typeof z==="boolean")I.boundary=4,I.storage=4;else if(z.isVector2)I.boundary=8,I.storage=8;else if(z.isVector3||z.isColor)I.boundary=16,I.storage=12;else if(z.isVector4)I.boundary=16,I.storage=16;else if(z.isMatrix3)I.boundary=16,I.storage=48;else if(z.isMatrix4)I.boundary=16,I.storage=64;else if(z.isTexture)S0("WebGLRenderer: Texture samplers can not be part of an uniforms group.");else if(ArrayBuffer.isView(z))I.boundary=16,I.storage=z.byteLength;else S0("WebGLRenderer: Unsupported uniform value type.",z);if(w===!0)I.boundary=16,I.storage=Math.ceil(I.storage/16)*16;return I}function F(z){let w=z.target;w.removeEventListener("dispose",F),J.deleteBuffer(W[w.id]),delete W[w.id],delete K[w.id]}function D(){for(let z in W)J.deleteBuffer(W[z]);W={},K={}}return{bind:H,update:Y,dispose:D}}var aU=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),H9=null;function rU(){if(H9===null)H9=new zQ(aU,16,16,l9,$9),H9.name="DFG_LUT",H9.minFilter=fJ,H9.magFilter=fJ,H9.wrapS=F7,H9.wrapT=F7,H9.generateMipmaps=!1,H9.needsUpdate=!0;return H9}class kW{constructor(J={}){let{canvas:Q=zZ(),context:$=null,depth:Z=!0,stencil:W=!1,alpha:K=!1,antialias:H=!1,premultipliedAlpha:Y=!0,preserveDrawingBuffer:X=!1,powerPreference:U="default",failIfMajorPerformanceCaveat:E=!1,reversedDepthBuffer:q=!1,outputBufferType:N=sJ}=J;this.isWebGLRenderer=!0;let M;if($!==null){if(typeof WebGLRenderingContext<"u"&&$ instanceof WebGLRenderingContext)throw Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");M=$.getContextAttributes().alpha}else M=K;let k=N,B=new Set([T6,C6,w6]),F=new Set([sJ,P9,S8,p9,_6,P6]),D=new Uint32Array(4),z=new Int32Array(4),w={textures:[],min:[],max:[],resolution:[],intensity:[]},I=null,P=null,A=[],G=[],L=null;this.domElement=Q,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=J9,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,g=!1,j=null,l=null,h=null,f=null;this._outputColorSpace=RZ;let s=0,t=0,b=null,J0=-1,c=null,r=new ZJ,V0=new ZJ,O0=null,o=new c0(0),Q0=0,k0=Q.width,_0=Q.height,P0=1,L0=null,i0=null,x0=new ZJ(0,0,k0,_0),v0=new ZJ(0,0,k0,_0),QJ=!1,n0=new N8,HJ=new P7,XJ=!1,OJ=!1,xJ=new KJ,YJ=new m,RJ=new ZJ,wJ={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},AJ=!1;function gJ(){return b===null?P0:1}let S=$;function pJ(R,C){return Q.getContext(R,C)}let a0,FJ,U0,e0,C0,y0,MJ,V,O,y,e,i,Z0,H0,d,n,K0,I0,_,u,a,$0,G0;try{let R={alpha:!0,depth:Z,stencil:W,antialias:H,premultipliedAlpha:Y,preserveDrawingBuffer:X,powerPreference:U,failIfMajorPerformanceCaveat:E};if("setAttribute"in Q)Q.setAttribute("data-engine",`three.js r${_$}`);if(Q.addEventListener("webglcontextlost",W0,!1),Q.addEventListener("webglcontextrestored",f0,!1),Q.addEventListener("webglcontextcreationerror",z0,!1),S===null){if(S=pJ("webgl2",R),S===null)if(pJ("webgl2"))throw Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.");else throw Error("THREE.WebGLRenderer: Error creating WebGL context.")}q0()}catch(R){throw Q.removeEventListener("webglcontextlost",W0,!1),Q.removeEventListener("webglcontextrestored",f0,!1),Q.removeEventListener("webglcontextcreationerror",z0,!1),w0("WebGLRenderer: "+R.message),R}function q0(){if(a0=new XX(S),a0.init(),a=new uU(S,a0),FJ=new rY(S,a0,J,a),U0=new lU(S,a0),FJ.reversedDepthBuffer&&q)U0.buffers.depth.setReversed(!0);l=S.createFramebuffer(),h=S.createFramebuffer(),f=S.createFramebuffer(),e0=new NX(S),C0=new wU,y0=new dU(S,a0,U0,C0,FJ,a,e0),MJ=new YX(T),V=new GK(S),$0=new oY(S,V),O=new UX(S,V,e0,$0),y=new qX(S,O,V,$0,e0),I0=new EX(S,FJ,y0),d=new tY(C0),e=new PU(T,MJ,a0,FJ,$0,d),i=new iU(T,C0),Z0=new TU,H0=new hU(a0),K0=new iY(T,MJ,U0,y,M,Y),n=new mU(T,y,FJ),G0=new oU(S,e0,FJ,U0),_=new aY(S,a0,e0),u=new GX(S,a0,e0),e0.programs=e.programs,T.capabilities=FJ,T.extensions=a0,T.properties=C0,T.renderLists=Z0,T.shadowMap=n,T.state=U0,T.info=e0}if(k!==sJ)L=new DX(k,Q.width,Q.height,H,Z,W);let D0=new RW(T,S);this.xr=D0,this.getContext=function(){return S},this.getContextAttributes=function(){return S.getContextAttributes()},this.forceContextLoss=function(){let R=a0.get("WEBGL_lose_context");if(R)R.loseContext()},this.forceContextRestore=function(){let R=a0.get("WEBGL_lose_context");if(R)R.restoreContext()},this.getPixelRatio=function(){return P0},this.setPixelRatio=function(R){if(R===void 0||R===P0)return;P0=R,this.setSize(k0,_0,!1)},this.getSize=function(R){return R.set(k0,_0)},this.setSize=function(R,C,p=!0){if(D0.isPresenting){S0("WebGLRenderer: Can't change size while VR device is presenting.");return}if(k0=R,_0=C,Q.width=Math.floor(R*P0),Q.height=Math.floor(C*P0),p===!0)Q.style.width=R+"px",Q.style.height=C+"px";if(L!==null)L.setSize(Q.width,Q.height);this.setViewport(0,0,R,C)},this.getDrawingBufferSize=function(R){return R.set(k0*P0,_0*P0).floor()},this.setDrawingBufferSize=function(R,C,p){if(k0=R,_0=C,P0=p,Q.width=Math.floor(R*p),Q.height=Math.floor(C*p),L!==null)L.setSize(Q.width,Q.height);this.setViewport(0,0,R,C)},this.setEffects=function(R){if(k===sJ){w0("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(R){for(let C=0;C<R.length;C++)if(R[C].isOutputPass===!0){S0("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(R||[])},this.getCurrentViewport=function(R){return R.copy(r)},this.getViewport=function(R){return R.copy(x0)},this.setViewport=function(R,C,p,v){if(R.isVector4)x0.set(R.x,R.y,R.z,R.w);else x0.set(R,C,p,v);U0.viewport(r.copy(x0).multiplyScalar(gJ()).round())},this.getScissor=function(R){return R.copy(v0)},this.setScissor=function(R,C,p,v){if(R.isVector4)v0.set(R.x,R.y,R.z,R.w);else v0.set(R,C,p,v);U0.scissor(V0.copy(v0).multiplyScalar(gJ()).round())},this.getScissorTest=function(){return QJ},this.setScissorTest=function(R){U0.setScissorTest(QJ=R)},this.setOpaqueSort=function(R){L0=R},this.setTransparentSort=function(R){i0=R},this.getClearColor=function(R){return R.copy(K0.getClearColor())},this.setClearColor=function(){K0.setClearColor(...arguments)},this.getClearAlpha=function(){return K0.getClearAlpha()},this.setClearAlpha=function(){K0.setClearAlpha(...arguments)},this.clear=function(R=!0,C=!0,p=!0){let v=0;if(R){let x=!1;if(b!==null){let Y0=b.texture.format;x=B.has(Y0)}if(x){let Y0=b.texture.type,R0=F.has(Y0),X0=K0.getClearColor(),F0=K0.getClearAlpha(),A0=X0.r,T0=X0.g,p0=X0.b;if(R0)D[0]=A0,D[1]=T0,D[2]=p0,D[3]=F0,S.clearBufferuiv(S.COLOR,0,D);else z[0]=A0,z[1]=T0,z[2]=p0,z[3]=F0,S.clearBufferiv(S.COLOR,0,z)}else v|=S.COLOR_BUFFER_BIT}if(C)v|=S.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0);if(p)v|=S.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295);if(v!==0)S.clear(v)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(R){R.setRenderer(this),j=R},this.dispose=function(){if(Q.removeEventListener("webglcontextlost",W0,!1),Q.removeEventListener("webglcontextrestored",f0,!1),Q.removeEventListener("webglcontextcreationerror",z0,!1),L!==null)L.dispose();K0.dispose(),Z0.dispose(),H0.dispose(),y0.dispose(),C0.dispose(),MJ.dispose(),y.dispose(),O.dispose(),$0.dispose(),G0.dispose(),e.dispose(),D0.dispose(),D0.removeEventListener("sessionstart",nQ),D0.removeEventListener("sessionend",sQ),T9.stop()};function W0(R){R.preventDefault(),DQ("WebGLRenderer: Context Lost."),g=!0}function f0(){DQ("WebGLRenderer: Context Restored."),g=!1;let R=e0.autoReset,C=n.enabled,p=n.autoUpdate,v=n.needsUpdate,x=n.type;q0(),e0.autoReset=R,n.enabled=C,n.autoUpdate=p,n.needsUpdate=v,n.type=x}function z0(R){w0("WebGLRenderer: A WebGL context could not be created. Reason: ",R.statusMessage)}function N0(R){let C=R.target;C.removeEventListener("dispose",N0),b0(C)}function b0(R){UJ(R),C0.remove(R)}function UJ(R){let C=C0.get(R).programs;if(C!==void 0){if(C.forEach(function(p){e.releaseProgram(p)}),R.isShaderMaterial||R.isNodeMaterial)e.releaseShaderCache(R)}}this.renderBufferDirect=function(R,C,p,v,x,Y0){if(C===null)C=wJ;let R0=x.isMesh&&x.matrixWorld.determinantAffine()<0,X0=BW(R,C,p,v,x);U0.setMaterial(v,R0);let F0=p.index,A0=1;if(v.wireframe===!0){if(F0=O.getWireframeAttribute(p),F0===void 0)return;A0=2}let T0=p.drawRange,p0=p.attributes.position,B0=T0.start*A0,g0=(T0.start+T0.count)*A0;if(Y0!==null)B0=Math.max(B0,Y0.start*A0),g0=Math.min(g0,(Y0.start+Y0.count)*A0);if(F0!==null)B0=Math.max(B0,0),g0=Math.min(g0,F0.count);else if(p0!==void 0&&p0!==null)B0=Math.max(B0,0),g0=Math.min(g0,p0.count);let WJ=g0-B0;if(WJ<0||WJ===1/0)return;$0.setup(x,v,X0,p,F0);let JJ,r0=_;if(F0!==null)JJ=V.get(F0),r0=u,r0.setIndex(JJ);if(x.isMesh)if(v.wireframe===!0)U0.setLineWidth(v.wireframeLinewidth*gJ()),r0.setMode(S.LINES);else r0.setMode(S.TRIANGLES);else if(x.isLine){let kJ=v.linewidth;if(kJ===void 0)kJ=1;if(U0.setLineWidth(kJ*gJ()),x.isLineSegments)r0.setMode(S.LINES);else if(x.isLineLoop)r0.setMode(S.LINE_LOOP);else r0.setMode(S.LINE_STRIP)}else if(x.isPoints)r0.setMode(S.POINTS);else if(x.isSprite)r0.setMode(S.TRIANGLES);if(x.isBatchedMesh)if(!a0.get("WEBGL_multi_draw")){let{_multiDrawStarts:kJ,_multiDrawCounts:M0,_multiDrawCount:_J}=x,s0=F0?V.get(F0).bytesPerElement:1,S9=C0.get(v).currentProgram.getUniforms();for(let LJ=0;LJ<_J;LJ++)S9.setValue(S,"_gl_DrawID",LJ),r0.render(kJ[LJ]/s0,M0[LJ])}else r0.renderMultiDraw(x._multiDrawStarts,x._multiDrawCounts,x._multiDrawCount);else if(x.isInstancedMesh)r0.renderInstances(B0,WJ,x.count);else if(p.isInstancedBufferGeometry){let kJ=p._maxInstanceCount!==void 0?p._maxInstanceCount:1/0,M0=Math.min(p.instanceCount,kJ);r0.renderInstances(B0,WJ,M0)}else r0.render(B0,WJ)};function jJ(R,C,p,v){if(j!==null&&R.isNodeMaterial)j.setObject(v,R);if(XJ===!0)d.setState(R,p,!1);if(R.transparent===!0&&R.side===eJ&&R.forceSinglePass===!1)R.side=PJ,R.needsUpdate=!0,V8(R,C,v),R.side=q8,R.needsUpdate=!0,V8(R,C,v),R.side=eJ;else V8(R,C,v)}this.compile=function(R,C,p=null){if(p===null)p=R;if(j!==null)j.renderStart(R,C,p);if(P=H0.get(p),P.init(C),G.push(P),p.traverseVisible(function(x){if(x.isLight&&x.layers.test(C.layers)){if(P.pushLight(x),x.castShadow)P.pushShadow(x)}}),R!==p)R.traverseVisible(function(x){if(x.isLight&&x.layers.test(C.layers)){if(P.pushLight(x),x.castShadow)P.pushShadow(x)}});if(P.setupLights(),j!==null)j.updateLights(P.state.lightsArray);if(OJ=this.localClippingEnabled,XJ=d.init(this.clippingPlanes,OJ),XJ===!0)d.setGlobalState(this.clippingPlanes,C);if(j!==null)n.render(P.state.shadowsArray,p,C);let v=new Set;if(R.traverse(function(x){if(!(x.isMesh||x.isPoints||x.isLine||x.isSprite))return;let Y0=x.material;if(Y0)if(Array.isArray(Y0))for(let R0=0;R0<Y0.length;R0++){let X0=Y0[R0];jJ(X0,p,C,x),v.add(X0)}else jJ(Y0,p,C,x),v.add(Y0)}),P=G.pop(),j!==null)j.renderEnd();return v},this.compileAsync=function(R,C,p=null){let v=this.compile(R,C,p);return new Promise((x)=>{function Y0(){if(v.forEach(function(R0){let F0=C0.get(R0).currentProgram;if(F0===void 0||F0.isReady())v.delete(R0)}),v.size===0){x(R);return}setTimeout(Y0,10)}if(a0.get("KHR_parallel_shader_compile")!==null)Y0();else setTimeout(Y0,10)})};let m7=null;function LW(R){if(m7)m7(R)}function nQ(){T9.stop()}function sQ(){T9.start()}let T9=new JW;if(T9.setAnimationLoop(LW),typeof self<"u")T9.setContext(self);this.setAnimationLoop=function(R){m7=R,D0.setAnimationLoop(R),R===null?T9.stop():T9.start()},D0.addEventListener("sessionstart",nQ),D0.addEventListener("sessionend",sQ),this.render=function(R,C){if(C!==void 0&&C.isCamera!==!0){w0("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(g===!0)return;if(j!==null)j.renderStart(R,C);let p=D0.enabled===!0&&D0.isPresenting===!0,v=L!==null&&(b===null||p)&&L.begin(T,b);if(R.matrixWorldAutoUpdate===!0)R.updateMatrixWorld();if(C.parent===null&&C.matrixWorldAutoUpdate===!0)C.updateMatrixWorld();if(D0.enabled===!0&&D0.isPresenting===!0&&(L===null||L.isCompositing()===!1)){if(D0.cameraAutoUpdate===!0)D0.updateCamera(C);C=D0.getCamera()}if(R.isScene===!0)R.onBeforeRender(T,R,C,b);if(P=H0.get(R,G.length),P.init(C),P.state.textureUnits=y0.getTextureUnits(),G.push(P),xJ.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse),C.isArrayCamera)HJ.setFromArrayCamera(C);else n0.setFromProjectionMatrix(xJ,FQ,C.reversedDepth);if(OJ=this.localClippingEnabled,XJ=d.init(this.clippingPlanes,OJ),I=Z0.get(R,A.length),I.init(),A.push(I),this.info.render.frame++,D0.enabled===!0&&D0.isPresenting===!0){let R0=T.xr.getDepthSensingMesh();if(R0!==null)l7(R0,C,-1/0,T.sortObjects)}if(l7(R,C,0,T.sortObjects),I.finish(),j!==null)j.updateLights(P.state.lightsArray);if(T.sortObjects===!0)I.sort(L0,i0);if(AJ=D0.enabled===!1||D0.isPresenting===!1||D0.hasDepthSensing()===!1,AJ)K0.addToRenderList(I,R);if(this.info.autoReset===!0)this.info.reset();if(XJ===!0)d.beginShadows();let x=P.state.shadowsArray;if(n.render(x,R,C),XJ===!0)d.endShadows();if((v&&L.hasRenderPass())===!1){let{opaque:R0,transmissive:X0}=I;if(P.setupLights(),C.isArrayCamera){let F0=C.cameras;if(X0.length>0)for(let A0=0,T0=F0.length;A0<T0;A0++){let p0=F0[A0];oQ(R0,X0,R,p0)}if(AJ)K0.render(R);for(let A0=0,T0=F0.length;A0<T0;A0++){let p0=F0[A0];iQ(I,R,p0,p0.viewport)}}else{if(X0.length>0)oQ(R0,X0,R,C);if(AJ)K0.render(R);iQ(I,R,C)}}if(b!==null&&t===0)y0.updateMultisampleRenderTarget(b),y0.updateRenderTargetMipmap(b);if(v)L.end(T);if(R.isScene===!0)R.onAfterRender(T,R,C);if($0.resetDefaultState(),J0=-1,c=null,G.pop(),G.length>0){if(P=G[G.length-1],y0.setTextureUnits(P.state.textureUnits),XJ===!0)d.setGlobalState(T.clippingPlanes,P.state.camera)}else P=null;if(A.pop(),A.length>0)I=A[A.length-1];else I=null;if(j!==null)j.renderEnd()};function l7(R,C,p,v){if(R.visible===!1)return;if(R.layers.test(C.layers)){if(R.isGroup)p=R.renderOrder;else if(R.isLOD){if(R.autoUpdate===!0)R.update(C)}else if(R.isLight){if(P.pushLight(R),R.castShadow)P.pushShadow(R)}else if(R.isSprite){let R0=C.isArrayCamera?HJ:n0;if(!R.frustumCulled||R.intersectsFrustum(R0)){if(v)RJ.setFromMatrixPosition(R.matrixWorld).applyMatrix4(xJ);let X0=y.update(R),F0=R.material;if(F0.visible)I.push(R,X0,F0,p,RJ.z,null,C)}}else if(R.isMesh||R.isLine||R.isPoints){let R0=C.isArrayCamera?HJ:n0;if(!R.frustumCulled||R.intersectsFrustum(R0)){let X0=y.update(R),F0=R.material;if(v){if(R.boundingSphere!==void 0){if(R.boundingSphere===null)R.computeBoundingSphere();RJ.copy(R.boundingSphere.center)}else{if(X0.boundingSphere===null)X0.computeBoundingSphere();RJ.copy(X0.boundingSphere.center)}RJ.applyMatrix4(R.matrixWorld).applyMatrix4(xJ)}if(Array.isArray(F0)){let A0=X0.groups;for(let T0=0,p0=A0.length;T0<p0;T0++){let B0=A0[T0],g0=F0[B0.materialIndex];if(g0&&g0.visible)I.push(R,X0,g0,p,RJ.z,B0,C)}}else if(F0.visible)I.push(R,X0,F0,p,RJ.z,null,C)}}}let Y0=R.children;for(let R0=0,X0=Y0.length;R0<X0;R0++)l7(Y0[R0],C,p,v)}function iQ(R,C,p,v){let{opaque:x,transmissive:Y0,transparent:R0}=R;if(P.setupLightsView(p),XJ===!0)d.setGlobalState(T.clippingPlanes,p);if(v)U0.viewport(r.copy(v));if(x.length>0)p8(x,C,p);if(Y0.length>0)p8(Y0,C,p);if(R0.length>0)p8(R0,C,p);U0.buffers.depth.setTest(!0),U0.buffers.depth.setMask(!0),U0.buffers.color.setMask(!0),U0.setPolygonOffset(!1)}function oQ(R,C,p,v){if((p.isScene===!0?p.overrideMaterial:null)!==null)return;if(P.state.transmissionRenderTarget[v.id]===void 0){let B0=a0.has("EXT_color_buffer_half_float")||a0.has("EXT_color_buffer_float");P.state.transmissionRenderTarget[v.id]=new hJ(1,1,{generateMipmaps:!0,type:B0?$9:sJ,minFilter:D8,samples:Math.max(4,FJ.samples),stencilBuffer:W,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:m0.workingColorSpace})}let Y0=P.state.transmissionRenderTarget[v.id],R0=v.viewport||r;Y0.setSize(R0.z*T.transmissionResolutionScale,R0.w*T.transmissionResolutionScale);let X0=T.getRenderTarget(),F0=T.getActiveCubeFace(),A0=T.getActiveMipmapLevel();if(T.setRenderTarget(Y0),T.getClearColor(o),Q0=T.getClearAlpha(),Q0<1)T.setClearColor(16777215,0.5);if(T.clear(),AJ)K0.render(p);let T0=T.toneMapping;T.toneMapping=J9;let p0=v.viewport;if(v.viewport!==void 0)v.viewport=void 0;if(P.setupLightsView(v),XJ===!0)d.setGlobalState(T.clippingPlanes,v);if(p8(R,p,v),y0.updateMultisampleRenderTarget(Y0),y0.updateRenderTargetMipmap(Y0),a0.has("WEBGL_multisampled_render_to_texture")===!1){let B0=!1;for(let g0=0,WJ=C.length;g0<WJ;g0++){let JJ=C[g0],{object:r0,geometry:kJ,material:M0,group:_J}=JJ;if(M0.side===eJ&&r0.layers.test(v.layers)){let s0=M0.side;M0.side=PJ,M0.needsUpdate=!0,aQ(r0,p,v,kJ,M0,_J),M0.side=s0,M0.needsUpdate=!0,B0=!0}}if(B0===!0)y0.updateMultisampleRenderTarget(Y0),y0.updateRenderTargetMipmap(Y0)}if(T.setRenderTarget(X0,F0,A0),T.setClearColor(o,Q0),p0!==void 0)v.viewport=p0;T.toneMapping=T0}function p8(R,C,p){let v=C.isScene===!0?C.overrideMaterial:null;for(let x=0,Y0=R.length;x<Y0;x++){let R0=R[x],{object:X0,geometry:F0,group:A0}=R0,T0=R0.material;if(T0.allowOverride===!0&&v!==null)T0=v;if(X0.layers.test(p.layers))aQ(X0,C,p,F0,T0,A0)}}function aQ(R,C,p,v,x,Y0){if(j!==null&&x.isNodeMaterial)j.setObject(R,x);if(R.onBeforeRender(T,C,p,v,x,Y0),R.modelViewMatrix.multiplyMatrices(p.matrixWorldInverse,R.matrixWorld),R.normalMatrix.getNormalMatrix(R.modelViewMatrix),x.onBeforeRender(T,C,p,v,R,Y0),x.transparent===!0&&x.side===eJ&&x.forceSinglePass===!1)x.side=PJ,x.needsUpdate=!0,T.renderBufferDirect(p,C,v,x,R,Y0),x.side=q8,x.needsUpdate=!0,T.renderBufferDirect(p,C,v,x,R,Y0),x.side=eJ;else T.renderBufferDirect(p,C,v,x,R,Y0);R.onAfterRender(T,C,p,v,x,Y0)}function rQ(R){let C=0;for(let p of R)if(p.texture!==null)C++;return C}function V8(R,C,p){if(C.isScene!==!0)C=wJ;let v=C0.get(R),x=P.state.lights,Y0=P.state.shadowsArray,R0=x.state.version,X0=e.getParameters(R,x.state,Y0,C,p,P.state.lightProbeGridArray),F0=e.getProgramCacheKey(X0),A0=v.programs;v.environment=R.isMeshStandardMaterial||R.isMeshLambertMaterial||R.isMeshPhongMaterial?C.environment:null,v.fog=C.fog;let T0=R.isMeshStandardMaterial||R.isMeshLambertMaterial&&!R.envMap||R.isMeshPhongMaterial&&!R.envMap;if(v.envMap=MJ.get(R.envMap||v.environment,T0),v.envMapRotation=v.environment!==null&&R.envMap===null?C.environmentRotation:R.envMapRotation,A0===void 0)R.addEventListener("dispose",N0),A0=new Map,v.programs=A0,v.programVariants=new Map;let p0=A0.get(F0);if(p0!==void 0){if(v.currentProgram===p0&&v.lightsStateVersion===R0)return eQ(R,X0),p0}else{if(X0.uniforms=e.getUniforms(R),j!==null&&R.isNodeMaterial)j.build(R,p,X0);R.onBeforeCompile(X0,T),p0=e.acquireProgram(X0,F0),A0.set(F0,p0),v.uniforms=X0.uniforms}let B0=v.uniforms;if(!R.isShaderMaterial&&!R.isRawShaderMaterial||R.clipping===!0)B0.clippingPlanes=d.uniform;if(eQ(R,X0),v.needsLights=IW(R),v.lightsStateVersion=R0,v.needsLights)B0.ambientLightColor.value=x.state.ambient,B0.sunLights.value=x.state.sun,B0.sunLightShadows.value=x.state.sunShadow,B0.directionalLights.value=x.state.directional,B0.directionalLightShadows.value=x.state.directionalShadow,B0.spotLights.value=x.state.spot,B0.spotLightShadows.value=x.state.spotShadow,B0.rectAreaLights.value=x.state.rectArea,B0.ltc_1.value=x.state.rectAreaLTC1,B0.ltc_2.value=x.state.rectAreaLTC2,B0.pointLights.value=x.state.point,B0.pointLightShadows.value=x.state.pointShadow,B0.hemisphereLights.value=x.state.hemi,B0.sunShadowMatrix.value=x.state.sunShadowMatrix,B0.sunShadowCascade.value=x.state.sunShadowCascade,B0.directionalShadowMatrix.value=x.state.directionalShadowMatrix,B0.spotLightMatrix.value=x.state.spotLightMatrix,B0.spotLightMap.value=x.state.spotLightMap,B0.pointShadowMatrix.value=x.state.pointShadowMatrix;return v.numLightProbeGrids=rQ(P.state.lightProbeGridArray),v.currentProgram=p0,v.uniformsList=null,p0}function VW(R,C,p,v,x){let Y0=C0.get(R),R0=Y0.currentProgram.id+","+v+","+x,X0=Y0.programVariants.get(R0);if(X0===void 0)X0=V8(R,C,p),Y0.programVariants.set(R0,X0);else Y0.currentProgram=X0,Y0.uniformsList=null,Y0.outputColorSpace=v,Y0.toneMapping=x;return X0}function tQ(R){if(R.uniformsList===null){let C=R.currentProgram.getUniforms();R.uniformsList=g8.seqWithValue(C.seq,R.uniforms)}return R.uniformsList}function eQ(R,C){let p=C0.get(R);p.outputColorSpace=C.outputColorSpace,p.batching=C.batching,p.batchingColor=C.batchingColor,p.instancing=C.instancing,p.instancingColor=C.instancingColor,p.instancingMorph=C.instancingMorph,p.skinning=C.skinning,p.morphTargets=C.morphTargets,p.morphNormals=C.morphNormals,p.morphColors=C.morphColors,p.morphTargetsCount=C.morphTargetsCount,p.numClippingPlanes=C.numClippingPlanes,p.numIntersection=C.numClipIntersection,p.vertexAlphas=C.vertexAlphas,p.vertexTangents=C.vertexTangents,p.toneMapping=C.toneMapping}function BW(R,C,p,v,x){if(C.isScene!==!0)C=wJ;y0.resetTextureUnits();let Y0=C.fog,R0=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?C.environment:null,X0=b===null?T.outputColorSpace:b.isXRRenderTarget===!0?b.texture.colorSpace:m0.workingColorSpace,F0=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,A0=MJ.get(v.envMap||R0,F0),T0=v.vertexColors===!0&&!!p.attributes.color&&p.attributes.color.itemSize===4,p0=!!p.attributes.tangent&&(!!v.normalMap||v.anisotropy>0),B0=!!p.morphAttributes.position,g0=!!p.morphAttributes.normal,WJ=!!p.morphAttributes.color,JJ=J9;if(v.toneMapped){if(b===null||b.isXRRenderTarget===!0)JJ=T.toneMapping}let r0=p.morphAttributes.position||p.morphAttributes.normal||p.morphAttributes.color,kJ=r0!==void 0?r0.length:0,M0=C0.get(v),_J=P.state.lights;if(XJ===!0){if(OJ===!0||R!==c){let $J=R===c&&v.id===J0;d.setState(v,R,$J)}}let s0=!1,S9=!1;if(v.version===M0.__version){if(M0.needsLights&&M0.lightsStateVersion!==_J.state.version)s0=!0;else if(x.isBatchedMesh&&M0.batching===!1)s0=!0;else if(!x.isBatchedMesh&&M0.batching===!0)s0=!0;else if(x.isBatchedMesh&&M0.batchingColor===!0&&x._colorsTexture===null)s0=!0;else if(x.isBatchedMesh&&M0.batchingColor===!1&&x._colorsTexture!==null)s0=!0;else if(x.isInstancedMesh&&M0.instancing===!1)s0=!0;else if(!x.isInstancedMesh&&M0.instancing===!0)s0=!0;else if(x.isSkinnedMesh&&M0.skinning===!1)s0=!0;else if(!x.isSkinnedMesh&&M0.skinning===!0)s0=!0;else if(x.isInstancedMesh&&M0.instancingColor===!0&&x.instanceColor===null)s0=!0;else if(x.isInstancedMesh&&M0.instancingColor===!1&&x.instanceColor!==null)s0=!0;else if(x.isInstancedMesh&&M0.instancingMorph===!0&&x.morphTexture===null)s0=!0;else if(x.isInstancedMesh&&M0.instancingMorph===!1&&x.morphTexture!==null)s0=!0;else if(M0.envMap!==A0)s0=!0;else if(v.fog===!0&&M0.fog!==Y0)s0=!0;else if(M0.numClippingPlanes!==void 0&&(M0.numClippingPlanes!==d.numPlanes||M0.numIntersection!==d.numIntersection))s0=!0;else if(M0.vertexAlphas!==T0)s0=!0;else if(M0.vertexTangents!==p0)s0=!0;else if(M0.morphTargets!==B0)s0=!0;else if(M0.morphNormals!==g0)s0=!0;else if(M0.morphColors!==WJ)s0=!0;else if(M0.morphTargetsCount!==kJ)s0=!0;else if(M0.numLightProbeGrids!==rQ(P.state.lightProbeGridArray))s0=!0;else if(M0.outputColorSpace!==X0||M0.toneMapping!==JJ)S9=!0}else s0=!0,M0.__version=v.version;let LJ=M0.currentProgram;if(s0===!0||S9===!0){if(LJ=S9===!0?VW(v,C,x,X0,JJ):V8(v,C,x),j&&v.isNodeMaterial)j.onUpdateProgram(v,LJ,M0)}let m8=!1,L9=!1,j9=!1,u0=LJ.getUniforms(),DJ=M0.uniforms;if(U0.useProgram(LJ.program))m8=!0,L9=!0,j9=!0;if(v.id!==J0)J0=v.id,L9=!0;if(m8||c!==R){if(U0.buffers.depth.getReversed()&&R.reversedDepth!==!0)R._reversedDepth=!0,R.updateProjectionMatrix();u0.setValue(S,"projectionMatrix",R.projectionMatrix),u0.setValue(S,"viewMatrix",R.matrixWorldInverse);let NJ=u0.map.cameraPosition;if(NJ!==void 0)NJ.setValue(S,YJ.setFromMatrixPosition(R.matrixWorld));if(FJ.logarithmicDepthBuffer)u0.setValue(S,"logDepthBufFC",2/(Math.log(R.far+1)/Math.LN2));if(v.isMeshPhongMaterial||v.isMeshToonMaterial||v.isMeshLambertMaterial||v.isMeshBasicMaterial||v.isMeshStandardMaterial||v.isShaderMaterial)u0.setValue(S,"isOrthographic",R.isOrthographicCamera===!0);if(c!==R)c=R,L9=!0,j9=!0}if(M0.needsLights){if(_J.state.sunShadowMap.length>0)u0.setValue(S,"sunShadowMap",_J.state.sunShadowMap,y0);if(_J.state.directionalShadowMap.length>0)u0.setValue(S,"directionalShadowMap",_J.state.directionalShadowMap,y0);if(_J.state.spotShadowMap.length>0)u0.setValue(S,"spotShadowMap",_J.state.spotShadowMap,y0);if(_J.state.pointShadowMap.length>0)u0.setValue(S,"pointShadowMap",_J.state.pointShadowMap,y0)}if(x.isSkinnedMesh){u0.setOptional(S,x,"bindMatrix"),u0.setOptional(S,x,"bindMatrixInverse");let $J=x.skeleton;if($J){if($J.boneTexture===null)$J.computeBoneTexture();u0.setValue(S,"boneTexture",$J.boneTexture,y0)}}if(x.isBatchedMesh){if(u0.setOptional(S,x,"batchingTexture"),u0.setValue(S,"batchingTexture",x._matricesTexture,y0),u0.setOptional(S,x,"batchingIdTexture"),u0.setValue(S,"batchingIdTexture",x._indirectTexture,y0),u0.setOptional(S,x,"batchingColorTexture"),x._colorsTexture!==null)u0.setValue(S,"batchingColorTexture",x._colorsTexture,y0)}let mJ=p.morphAttributes;if(mJ.position!==void 0||mJ.normal!==void 0||mJ.color!==void 0)I0.update(x,p,LJ);if(L9||M0.receiveShadow!==x.receiveShadow)M0.receiveShadow=x.receiveShadow,u0.setValue(S,"receiveShadow",x.receiveShadow);if((v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial)&&v.envMap===null&&C.environment!==null)DJ.envMapIntensity.value=C.environmentIntensity;if(DJ.dfgLUT!==void 0)DJ.dfgLUT.value=rU();if(L9){if(u0.setValue(S,"toneMappingExposure",T.toneMappingExposure),M0.needsLights)zW(DJ,j9);if(Y0&&v.fog===!0)i.refreshFogUniforms(DJ,Y0);if(i.refreshMaterialUniforms(DJ,v,P0,_0,P.state.transmissionRenderTarget[R.id]),M0.needsLights&&M0.numLightProbeGrids>0){let $J=w,NJ=0;for(let iJ of P.state.lightProbeGridArray){if(iJ.texture===null)continue;$J.textures[NJ]=iJ.texture,$J.min[NJ]=iJ.boundingBox.min,$J.max[NJ]=iJ.boundingBox.max,$J.resolution[NJ]=iJ.resolution,$J.intensity[NJ]=iJ.intensity,NJ++}for(let iJ in $J)$J[iJ].length=NJ;DJ.probesSH.value=$J.textures,DJ.probesMin.value=$J.min,DJ.probesMax.value=$J.max,DJ.probesResolution.value=$J.resolution,DJ.probesIntensity.value=$J.intensity}g8.upload(S,tQ(M0),DJ,y0)}if(v.isShaderMaterial&&v.uniformsNeedUpdate===!0)g8.upload(S,tQ(M0),DJ,y0),v.uniformsNeedUpdate=!1;if(v.isSpriteMaterial)u0.setValue(S,"center",x.center);if(u0.setValue(S,"modelViewMatrix",x.modelViewMatrix),u0.setValue(S,"normalMatrix",x.normalMatrix),u0.setValue(S,"modelMatrix",x.matrixWorld),v.uniformsGroups!==void 0){let $J=v.uniformsGroups;for(let NJ=0,iJ=$J.length;NJ<iJ;NJ++){let Q$=$J[NJ];G0.update(Q$,LJ),G0.bind(Q$,LJ)}}return LJ}function zW(R,C){R.ambientLightColor.needsUpdate=C,R.sunLights.needsUpdate=C,R.sunLightShadows.needsUpdate=C,R.directionalLights.needsUpdate=C,R.directionalLightShadows.needsUpdate=C,R.pointLights.needsUpdate=C,R.pointLightShadows.needsUpdate=C,R.spotLights.needsUpdate=C,R.spotLightShadows.needsUpdate=C,R.rectAreaLights.needsUpdate=C,R.hemisphereLights.needsUpdate=C}function IW(R){return R.isMeshLambertMaterial||R.isMeshToonMaterial||R.isMeshPhongMaterial||R.isMeshStandardMaterial||R.isShadowMaterial||R.isShaderMaterial&&R.lights===!0}this.getActiveCubeFace=function(){return s},this.getActiveMipmapLevel=function(){return t},this.getRenderTarget=function(){return b},this.setRenderTargetTextures=function(R,C,p){let v=C0.get(R);if(v.__autoAllocateDepthBuffer=R.resolveDepthBuffer===!1,v.__autoAllocateDepthBuffer===!1)v.__useRenderToTexture=!1;C0.get(R.texture).__webglTexture=C,C0.get(R.depthTexture).__webglTexture=v.__autoAllocateDepthBuffer?void 0:p,v.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(R,C){let p=C0.get(R);p.__webglFramebuffer=C,p.__useDefaultFramebuffer=C===void 0},this.setRenderTarget=function(R,C=0,p=0){b=R,s=C,t=p;let v=null,x=!1,Y0=!1;if(R){let X0=C0.get(R);if(X0.__useDefaultFramebuffer!==void 0){U0.bindFramebuffer(S.FRAMEBUFFER,X0.__webglFramebuffer),r.copy(R.viewport),V0.copy(R.scissor),O0=R.scissorTest,U0.viewport(r),U0.scissor(V0),U0.setScissorTest(O0),J0=-1;return}else if(X0.__webglFramebuffer===void 0)y0.setupRenderTarget(R);else if(X0.__hasExternalTextures)y0.rebindTextures(R,C0.get(R.texture).__webglTexture,C0.get(R.depthTexture).__webglTexture);else if(R.depthBuffer){let T0=R.depthTexture;if(X0.__boundDepthTexture!==T0){if(T0!==null&&C0.has(T0)&&(R.width!==T0.image.width||R.height!==T0.image.height))throw Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");y0.setupDepthRenderbuffer(R)}}let F0=R.texture;if(F0.isData3DTexture||F0.isDataArrayTexture||F0.isCompressedArrayTexture)Y0=!0;let A0=C0.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget){if(Array.isArray(A0[C]))v=A0[C][p];else v=A0[C];x=!0}else if(R.samples>0&&y0.useMultisampledRTT(R)===!1)v=C0.get(R).__webglMultisampledFramebuffer;else if(Array.isArray(A0))v=A0[p];else v=A0;r.copy(R.viewport),V0.copy(R.scissor),O0=R.scissorTest}else r.copy(x0).multiplyScalar(P0).round(),V0.copy(v0).multiplyScalar(P0).round(),O0=QJ;if(p!==0)v=l;if(U0.bindFramebuffer(S.FRAMEBUFFER,v))U0.drawBuffers(R,v);if(U0.viewport(r),U0.scissor(V0),U0.setScissorTest(O0),x){let X0=C0.get(R.texture);S.framebufferTexture2D(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_CUBE_MAP_POSITIVE_X+C,X0.__webglTexture,p)}else if(Y0){let X0=C;for(let F0=0;F0<R.textures.length;F0++){let A0=C0.get(R.textures[F0]);S.framebufferTextureLayer(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0+F0,A0.__webglTexture,p,X0)}}else if(R!==null&&p!==0){let X0=C0.get(R.texture);S.framebufferTexture2D(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,X0.__webglTexture,p)}J0=-1};function J$(R){let C=C0.get(R);if(C.__readFormat!==R.format||C.__readType!==R.type)C.__readFormat=R.format,C.__readType=R.type,C.__formatReadable=FJ.textureFormatReadable(R.format),C.__typeReadable=FJ.textureTypeReadable(R.type);return C}if(this.readRenderTargetPixels=function(R,C,p,v,x,Y0,R0,X0=0){if(!(R&&R.isWebGLRenderTarget)){w0("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let F0=C0.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&R0!==void 0)F0=F0[R0];if(Array.isArray(F0))F0=F0[0];if(F0){let A0=U0.getBoundFramebuffer(S.READ_FRAMEBUFFER);U0.bindFramebuffer(S.READ_FRAMEBUFFER,F0);try{let T0=R.textures[X0],p0=T0.format,B0=T0.type;if(R.textures.length>1)S.readBuffer(S.COLOR_ATTACHMENT0+X0);let g0=J$(T0);if(g0.__formatReadable===!1){w0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(g0.__typeReadable===!1){w0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}if(C>=0&&C<=R.width-v&&(p>=0&&p<=R.height-x))S.readPixels(C,p,v,x,a.convert(p0),a.convert(B0),Y0)}finally{U0.bindFramebuffer(S.READ_FRAMEBUFFER,A0)}}},this.readRenderTargetPixelsAsync=async function(R,C,p,v,x,Y0,R0,X0=0){if(!(R&&R.isWebGLRenderTarget))throw Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let F0=C0.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&R0!==void 0)F0=F0[R0];if(Array.isArray(F0))F0=F0[0];if(F0)if(C>=0&&C<=R.width-v&&(p>=0&&p<=R.height-x)){let A0=U0.getBoundFramebuffer(S.READ_FRAMEBUFFER);U0.bindFramebuffer(S.READ_FRAMEBUFFER,F0);let T0=R.textures[X0],p0=T0.format,B0=T0.type;if(R.textures.length>1)S.readBuffer(S.COLOR_ATTACHMENT0+X0);let g0=J$(T0);if(g0.__formatReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(g0.__typeReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let WJ=S.createBuffer();S.bindBuffer(S.PIXEL_PACK_BUFFER,WJ),S.bufferData(S.PIXEL_PACK_BUFFER,Y0.byteLength,S.STREAM_READ),S.readPixels(C,p,v,x,a.convert(p0),a.convert(B0),0),S.bindBuffer(S.PIXEL_PACK_BUFFER,null),U0.bindFramebuffer(S.READ_FRAMEBUFFER,A0);let JJ=S.fenceSync(S.SYNC_GPU_COMMANDS_COMPLETE,0);return S.flush(),await AZ(S,JJ,4),S.bindBuffer(S.PIXEL_PACK_BUFFER,WJ),S.getBufferSubData(S.PIXEL_PACK_BUFFER,0,Y0),S.bindBuffer(S.PIXEL_PACK_BUFFER,null),S.deleteBuffer(WJ),S.deleteSync(JJ),Y0}else throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(R,C=null,p=0){let v=Math.pow(2,-p),x=Math.floor(R.image.width*v),Y0=Math.floor(R.image.height*v),R0=C!==null?C.x:0,X0=C!==null?C.y:0;y0.setTexture2D(R,0),U0.activeTexture(S.TEXTURE0),S.copyTexSubImage2D(S.TEXTURE_2D,p,0,0,R0,X0,x,Y0),U0.unbindTexture()},this.copyTextureToTexture=function(R,C,p=null,v=null,x=0,Y0=0){let R0,X0,F0,A0,T0,p0,B0,g0,WJ,JJ=R.isCompressedTexture?R.mipmaps[Y0]:R.image;if(p!==null)R0=p.max.x-p.min.x,X0=p.max.y-p.min.y,F0=p.isBox3?p.max.z-p.min.z:1,A0=p.min.x,T0=p.min.y,p0=p.isBox3?p.min.z:0;else{let u0=Math.pow(2,-x);if(R0=Math.floor(R.width*u0),X0=Math.floor(R.height*u0),R.isDataArrayTexture)F0=JJ.depth;else if(R.isData3DTexture)F0=Math.floor(JJ.depth*u0);else F0=1;A0=0,T0=0,p0=0}if(v!==null)B0=v.x,g0=v.y,WJ=v.z;else B0=0,g0=0,WJ=0;let r0=a.convert(C.format),kJ=a.convert(C.type),M0;if(C.isData3DTexture)y0.setTexture3D(C,0),M0=S.TEXTURE_3D;else if(C.isDataArrayTexture||C.isCompressedArrayTexture)y0.setTexture2DArray(C,0),M0=S.TEXTURE_2D_ARRAY;else y0.setTexture2D(C,0),M0=S.TEXTURE_2D;U0.activeTexture(S.TEXTURE0),U0.pixelStorei(S.UNPACK_FLIP_Y_WEBGL,C.flipY),U0.pixelStorei(S.UNPACK_PREMULTIPLY_ALPHA_WEBGL,C.premultiplyAlpha),U0.pixelStorei(S.UNPACK_ALIGNMENT,C.unpackAlignment);let _J=U0.getParameter(S.UNPACK_ROW_LENGTH),s0=U0.getParameter(S.UNPACK_IMAGE_HEIGHT),S9=U0.getParameter(S.UNPACK_SKIP_PIXELS),LJ=U0.getParameter(S.UNPACK_SKIP_ROWS),m8=U0.getParameter(S.UNPACK_SKIP_IMAGES);U0.pixelStorei(S.UNPACK_ROW_LENGTH,JJ.width),U0.pixelStorei(S.UNPACK_IMAGE_HEIGHT,JJ.height),U0.pixelStorei(S.UNPACK_SKIP_PIXELS,A0),U0.pixelStorei(S.UNPACK_SKIP_ROWS,T0),U0.pixelStorei(S.UNPACK_SKIP_IMAGES,p0);let L9=R.isDataArrayTexture||R.isData3DTexture,j9=C.isDataArrayTexture||C.isData3DTexture;if(R.isDepthTexture){let u0=C0.get(R),DJ=C0.get(C),mJ=C0.get(u0.__renderTarget),$J=C0.get(DJ.__renderTarget);U0.bindFramebuffer(S.READ_FRAMEBUFFER,mJ.__webglFramebuffer),U0.bindFramebuffer(S.DRAW_FRAMEBUFFER,$J.__webglFramebuffer);for(let NJ=0;NJ<F0;NJ++){if(L9)S.framebufferTextureLayer(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,C0.get(R).__webglTexture,x,p0+NJ),S.framebufferTextureLayer(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,C0.get(C).__webglTexture,Y0,WJ+NJ);S.blitFramebuffer(A0,T0,A0+R0,T0+X0,B0,g0,B0+R0,g0+X0,S.DEPTH_BUFFER_BIT,S.NEAREST)}U0.bindFramebuffer(S.READ_FRAMEBUFFER,null),U0.bindFramebuffer(S.DRAW_FRAMEBUFFER,null)}else if(x!==0||R.isRenderTargetTexture||C0.has(R)){let u0=C0.get(R),DJ=C0.get(C);U0.bindFramebuffer(S.READ_FRAMEBUFFER,h),U0.bindFramebuffer(S.DRAW_FRAMEBUFFER,f);for(let mJ=0;mJ<F0;mJ++){if(L9)S.framebufferTextureLayer(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,u0.__webglTexture,x,p0+mJ);else S.framebufferTexture2D(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,u0.__webglTexture,x);if(j9)S.framebufferTextureLayer(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,DJ.__webglTexture,Y0,WJ+mJ);else S.framebufferTexture2D(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,DJ.__webglTexture,Y0);if(x!==0)S.blitFramebuffer(A0,T0,A0+R0,T0+X0,B0,g0,B0+R0,g0+X0,S.COLOR_BUFFER_BIT,S.NEAREST);else if(j9)S.copyTexSubImage3D(M0,Y0,B0,g0,WJ+mJ,A0,T0,R0,X0);else S.copyTexSubImage2D(M0,Y0,B0,g0,A0,T0,R0,X0)}U0.bindFramebuffer(S.READ_FRAMEBUFFER,null),U0.bindFramebuffer(S.DRAW_FRAMEBUFFER,null)}else if(j9)if(R.isDataTexture||R.isData3DTexture)S.texSubImage3D(M0,Y0,B0,g0,WJ,R0,X0,F0,r0,kJ,JJ.data);else if(C.isCompressedArrayTexture)S.compressedTexSubImage3D(M0,Y0,B0,g0,WJ,JJ.width,JJ.height,F0,r0,JJ.data);else S.texSubImage3D(M0,Y0,B0,g0,WJ,R0,X0,F0,r0,kJ,JJ);else if(R.isDataTexture)S.texSubImage2D(S.TEXTURE_2D,Y0,B0,g0,R0,X0,r0,kJ,JJ.data);else if(R.isCompressedTexture)S.compressedTexSubImage2D(S.TEXTURE_2D,Y0,B0,g0,JJ.width,JJ.height,r0,JJ.data);else S.texSubImage2D(S.TEXTURE_2D,Y0,B0,g0,R0,X0,r0,kJ,JJ);if(U0.pixelStorei(S.UNPACK_ROW_LENGTH,_J),U0.pixelStorei(S.UNPACK_IMAGE_HEIGHT,s0),U0.pixelStorei(S.UNPACK_SKIP_PIXELS,S9),U0.pixelStorei(S.UNPACK_SKIP_ROWS,LJ),U0.pixelStorei(S.UNPACK_SKIP_IMAGES,m8),Y0===0&&C.generateMipmaps===!0&&C.mipmapsAutoUpdate===!0)S.generateMipmap(M0);U0.unbindTexture()},this.initRenderTarget=function(R){if(C0.get(R).__webglFramebuffer===void 0)y0.setupRenderTarget(R)},this.initTexture=function(R){if(R.isCubeTexture)y0.setTextureCube(R,0);else if(R.isData3DTexture)y0.setTexture3D(R,0);else if(R.isDataArrayTexture||R.isCompressedArrayTexture)y0.setTexture2DArray(R,0);else y0.setTexture2D(R,0);U0.unbindTexture()},this.resetState=function(){s=0,t=0,b=null,U0.reset(),$0.reset()},typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return FQ}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(J){this._outputColorSpace=J;let Q=this.getContext();Q.drawingBufferColorSpace=m0._getDrawingBufferColorSpace(J),Q.unpackColorSpace=m0._getUnpackColorSpace()}}export{kW as WebGLRenderer,ZJ as Vector4,m as Vector3,d0 as Vector2,K9 as ShaderMaterial,LQ as Scene,M8 as PlaneGeometry,y7 as OrthographicCamera,W9 as Mesh,zQ as DataTexture};
