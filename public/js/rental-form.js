// Mengisi nominal sewa otomatis dari harga kamar yang dipilih (masih bisa diubah Admin).
(function () {
  var room = document.getElementById('room_id');
  var nominal = document.getElementById('nominal_sewa');
  if (!room || !nominal) return;

  function fillPrice() {
    var option = room.options[room.selectedIndex];
    if (option && option.dataset.price && !nominal.dataset.touched) nominal.value = option.dataset.price;
  }
  nominal.addEventListener('input', function () { nominal.dataset.touched = '1'; });
  room.addEventListener('change', fillPrice);
  if (!nominal.value) fillPrice();
})();
