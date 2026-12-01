function Backdrop({ blur = false }) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#f6efe3]">
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat ${
          blur ? 'scale-105 blur-[3px]' : ''
        }`}
        style={{ backgroundImage: "url('/bg.png')" }}
      />
    </div>
  );
}

export default Backdrop;